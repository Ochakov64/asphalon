#import <React/RCTViewManager.h>
#import <React/RCTUIManager.h>

@interface RCT_EXTERN_MODULE(ProxiedWebViewManager, RCTViewManager)

RCT_EXPORT_VIEW_PROPERTY(url, NSString)
RCT_EXPORT_VIEW_PROPERTY(onNavigationChange, RCTDirectEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onLoadingChange, RCTDirectEventBlock)

RCT_EXTERN_METHOD(goBack:(nonnull NSNumber *)node)
RCT_EXTERN_METHOD(goForward:(nonnull NSNumber *)node)
RCT_EXTERN_METHOD(reload:(nonnull NSNumber *)node)

@end
