#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE(VoIPBridge, RCTEventEmitter)

RCT_EXTERN_METHOD(setBadgeCount:(nonnull NSNumber *)count)
RCT_EXTERN_METHOD(resetAudioSession)
RCT_EXTERN_METHOD(requestMicPermission:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(reportCallConnected:(NSString *)uuidString)
RCT_EXTERN_METHOD(endCallKitCall:(NSString *)uuidString reason:(NSString *)reason)
RCT_EXTERN_METHOD(updateCallKitName:(NSString *)uuidString
                  name:(NSString *)name
                  isVideo:(BOOL)isVideo)
RCT_EXTERN_METHOD(getNotificationStatus:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(getAPSEnvironment:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(openAppSettings)

@end
