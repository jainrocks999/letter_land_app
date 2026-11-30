#import "BannerClickBridge.h"

#import <CoreFoundation/CoreFoundation.h>
#import <UIKit/UIKit.h>
#import <dlfcn.h>
#import <mach/mach_time.h>
#import <objc/runtime.h>
#import <stdint.h>
#import <unistd.h>

/*
 * AdMob banner click-through URL JavaScript API mein nahi milta. Isliye gate
 * approve hone ke baad hum real native tap inject karte hain, aur AdMob ka
 * apna click handler same flow se browser kholta hai.
 *
 * NOTE: IOHIDEvent* / BKSHIDEvent* / _enqueueHIDEvent: private APIs hain.
 */
typedef CFTypeRef IOHIDEventRef;

typedef IOHIDEventRef (*CreateParentEventFn)(
    CFAllocatorRef allocator,
    uint64_t timestamp,
    uint32_t type,
    uint32_t index,
    uint32_t identity,
    uint32_t eventMask,
    uint32_t buttonMask,
    double x,
    double y,
    double z,
    double tipPressure,
    double barrelPressure,
    uint8_t range,
    uint8_t touch,
    uint32_t options);

typedef IOHIDEventRef (*CreateFingerEventFn)(
    CFAllocatorRef allocator,
    uint64_t timestamp,
    uint32_t index,
    uint32_t identity,
    uint32_t eventMask,
    double x,
    double y,
    double z,
    double tipPressure,
    double barrelPressure,
    uint8_t range,
    uint8_t touch,
    uint32_t options);

typedef void (*AppendEventFn)(IOHIDEventRef parent, IOHIDEventRef child, uint32_t options);
typedef void (*SetIntegerValueFn)(IOHIDEventRef event, uint32_t field, int32_t value);
typedef void (*SetDigitizerInfoFn)(
    IOHIDEventRef event,
    uint32_t contextId,
    uint8_t displayType,
    uint8_t hardwareType,
    void *reserved,
    uint32_t reserved1,
    uint32_t reserved2);
typedef void (*EnqueueEventFn)(id target, SEL selector, IOHIDEventRef event);

@implementation BannerClickBridge

RCT_EXPORT_MODULE(BannerClickBridge);

RCT_EXPORT_METHOD(tapAtX:(double)x y:(double)y)
{
  dispatch_async(dispatch_get_main_queue(), ^{
    [self injectTapAtX:x y:y];
  });
}

- (void)injectTapAtX:(double)x y:(double)y
{
  uint32_t contextId = [self windowContextId];
  uint64_t downTime = mach_absolute_time();

  IOHIDEventRef downEvent = [self digitizerEventAtX:x
                                                  y:y
                                              down:YES
                                         timestamp:downTime
                                        contextId:contextId];
  if (downEvent) {
    [self enqueueEvent:downEvent];
  }

  // UI touches need a separate, slightly later up event.
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.06 * NSEC_PER_SEC)),
                 dispatch_get_main_queue(), ^{
    IOHIDEventRef upEvent = [self digitizerEventAtX:x
                                                  y:y
                                              down:NO
                                         timestamp:mach_absolute_time()
                                        contextId:contextId];
    if (upEvent) {
      [self enqueueEvent:upEvent];
    }
  });
}

- (uint32_t)windowContextId
{
  UIApplication *application = [UIApplication sharedApplication];
  UIWindow *window = application.keyWindow ?: application.windows.firstObject;
  NSNumber *context = window ? [window valueForKey:@"_contextId"] : nil;
  return context ? context.unsignedIntValue : 0;
}

- (IOHIDEventRef)digitizerEventAtX:(double)x
                                 y:(double)y
                              down:(BOOL)down
                         timestamp:(uint64_t)timestamp
                        contextId:(uint32_t)contextId
{
  CreateParentEventFn createParent =
      (CreateParentEventFn)dlsym(RTLD_DEFAULT, "IOHIDEventCreateDigitizerEvent");
  CreateFingerEventFn createFinger =
      (CreateFingerEventFn)dlsym(RTLD_DEFAULT, "IOHIDEventCreateDigitizerFingerEvent");
  AppendEventFn append =
      (AppendEventFn)dlsym(RTLD_DEFAULT, "IOHIDEventAppendEvent");
  SetIntegerValueFn setInteger =
      (SetIntegerValueFn)dlsym(RTLD_DEFAULT, "IOHIDEventSetIntegerValue");
  SetDigitizerInfoFn setDigitizerInfo =
      (SetDigitizerInfoFn)dlsym(RTLD_DEFAULT, "BKSHIDEventSetDigitizerInfo");

  if (!createParent || !createFinger || !append) {
    NSLog(@"[BannerClickBridge] missing IOHID symbols");
    return NULL;
  }

  uint8_t range = down ? 1 : 0;
  uint8_t touch = down ? 1 : 0;
  double pressure = down ? 1.0 : 0.0;

  IOHIDEventRef parent = createParent(
      NULL,
      timestamp,
      3,      // transducer type used by the working in-app tap injection
      0,      // index
      0,      // identity
      0x23,   // event mask
      0,      // button mask
      0,      // x
      0,      // y
      0,      // z
      0,      // tip pressure
      0,      // barrel pressure
      range,
      touch,
      0       // options
  );

  if (!parent) {
    NSLog(@"[BannerClickBridge] failed to create parent event");
    return NULL;
  }

  // kIOHIDEventFieldDigitizerIsDisplayIntegrated-like field; required for UIKit
  // to accept the event as an in-app touch.
  if (down && setInteger) {
    setInteger(parent, 0x000b0019, 1);
  }

  IOHIDEventRef finger = createFinger(
      NULL,
      timestamp,
      1,      // finger index
      2,      // finger identity
      0x03,   // event mask
      x,
      y,
      0,      // z
      pressure,
      0,      // barrel pressure
      range,
      touch,
      0       // options
  );

  if (!finger) {
    NSLog(@"[BannerClickBridge] failed to create finger event");
    return NULL;
  }

  append(parent, finger, 0);

  if (setDigitizerInfo) {
    setDigitizerInfo(parent, contextId, 0, 0, NULL, 0, 0);
  }

  // Events are intentionally not released here; UIKit may retain them for the
  // duration of touch delivery. Two tiny leaks per approved ad click are fine
  // and avoid a use-after-free with this private API.
  return parent;
}

- (void)enqueueEvent:(IOHIDEventRef)event
{
  UIApplication *application = [UIApplication sharedApplication];
  SEL selector = NSSelectorFromString(@"_enqueueHIDEvent:");
  IMP implementation = class_getMethodImplementation(object_getClass(application), selector);
  if (!implementation) {
    NSLog(@"[BannerClickBridge] _enqueueHIDEvent: unavailable");
    return;
  }

  ((EnqueueEventFn)implementation)(application, selector, event);
}

@end
