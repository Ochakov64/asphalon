import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import PushKit
import CallKit
import AVFoundation

@main
class AppDelegate: UIResponder, UIApplicationDelegate, PKPushRegistryDelegate, CXProviderDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?
  var pushRegistry: PKPushRegistry?

  // CallKit
  var callProvider: CXProvider?
  var callController: CXCallController?
  // uuid → roomId so JS can match the Matrix call when sync delivers it
  var pendingCalls: [UUID: String] = [:]

  // Cached at launch from embedded.mobileprovision so JS can pick the right
  // pusher app_id (sandbox vs production) regardless of build configuration.
  // Values: "production" | "development" | "unknown".
  static var apsEnvironment: String = "unknown"
  static var signingTeamId: String = "unknown"

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Firebase disabled - GoogleService-Info.plist not configured
    // do {
    //   FirebaseApp.configure()
    // } catch {
    //   print("[Firebase] Configuration failed: \(error)")
    // }

    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    window = UIWindow(frame: UIScreen.main.bounds)

    factory.startReactNative(
      withModuleName: "AsphalonMobile",
      in: window,
      launchOptions: launchOptions
    )

    setupCallKit()
    logProvisioningProfile()

    // Delay push setup until React is initialized
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
      self.setupPushKit()
      self.setupAPNs(application)
    }

    return true
  }

  /// One-shot diagnostic: read embedded.mobileprovision from the bundle and
  /// log the aps-environment (sandbox vs production) and the signing team.
  /// If aps-environment=development but the JS pusher uses the production
  /// app_id (or vice-versa), APNs rejects every push with BadDeviceToken,
  /// which is exactly the symptom the user is seeing.
  private func logProvisioningProfile() {
    guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
          let data = try? Data(contentsOf: url) else {
      // App Store builds have their provisioning profile stripped by Apple
      // during processing, so .mobileprovision is missing. In that case we
      // can trust that the build is production (App Store distributes only
      // signed-for-production binaries).
      NSLog("[push-diag] no embedded.mobileprovision in bundle — assuming App Store production build")
      AppDelegate.apsEnvironment = "production"
      return
    }
    // The provisioning profile is a CMS-signed plist. Extract the inner
    // <?xml … </plist> blob with a byte-range search rather than pulling in
    // Security.framework to parse the signature.
    guard let str = String(data: data, encoding: .isoLatin1),
          let start = str.range(of: "<?xml"),
          let end = str.range(of: "</plist>") else {
      NSLog("[push-diag] couldn't locate plist payload inside provisioning profile")
      return
    }
    let plistText = str[start.lowerBound..<end.upperBound]
    guard let plistData = plistText.data(using: .isoLatin1),
          let plist = try? PropertyListSerialization.propertyList(from: plistData, options: [], format: nil) as? [String: Any] else {
      NSLog("[push-diag] couldn't deserialize provisioning-profile plist")
      return
    }
    let entitlements = plist["Entitlements"] as? [String: Any] ?? [:]
    let apsEnv = entitlements["aps-environment"] as? String ?? "unknown"
    let teamId = (plist["TeamIdentifier"] as? [String])?.first ?? "unknown"
    let profileName = plist["Name"] as? String ?? "<unnamed>"
    let appId = entitlements["application-identifier"] as? String ?? "<missing>"
    AppDelegate.apsEnvironment = apsEnv
    AppDelegate.signingTeamId = teamId
    NSLog("[push-diag] provisioning profile: name=\"\(profileName)\" team=\(teamId) appId=\(appId) aps-environment=\(apsEnv)")
  }

  private func setupCallKit() {
    let config = CXProviderConfiguration()
    config.supportsVideo = true
    config.maximumCallsPerCallGroup = 1
    config.supportedHandleTypes = [.generic]
    config.includesCallsInRecents = true
    if let icon = UIImage(named: "AppIcon") {
      config.iconTemplateImageData = icon.pngData()
    }
    let provider = CXProvider(configuration: config)
    provider.setDelegate(self, queue: nil)
    callProvider = provider
    callController = CXCallController()
  }

  private func setupPushKit() {
    NSLog("[push-diag] setupPushKit called — creating PKPushRegistry")
    let registry = PKPushRegistry(queue: .main)
    registry.delegate = self
    registry.desiredPushTypes = [.voIP]
    pushRegistry = registry
  }

  private func setupAPNs(_ application: UIApplication) {
    NSLog("[push-diag] setupAPNs called")
    UNUserNotificationCenter.current().delegate = self

    UNUserNotificationCenter.current().getNotificationSettings { settings in
      NSLog("[push-diag] pre-grant settings: authorizationStatus=\(settings.authorizationStatus.rawValue) alert=\(settings.alertSetting.rawValue) sound=\(settings.soundSetting.rawValue) badge=\(settings.badgeSetting.rawValue) lockScreen=\(settings.lockScreenSetting.rawValue) notificationCenter=\(settings.notificationCenterSetting.rawValue)")
    }

    let options: UNAuthorizationOptions = [.alert, .sound, .badge]
    UNUserNotificationCenter.current().requestAuthorization(options: options) { granted, error in
      NSLog("[push-diag] requestAuthorization result granted=\(granted) error=\(error?.localizedDescription ?? "none")")
      // Re-query AFTER the grant so we know what the user actually allowed
      // — if authorizationStatus=2 but alert=0 the user (or a Focus mode)
      // disabled banners in Settings, and the in-app red banner will tell
      // them to fix it.
      UNUserNotificationCenter.current().getNotificationSettings { settings in
        NSLog("[push-diag] post-grant settings: authorizationStatus=\(settings.authorizationStatus.rawValue) alert=\(settings.alertSetting.rawValue) sound=\(settings.soundSetting.rawValue) badge=\(settings.badgeSetting.rawValue) lockScreen=\(settings.lockScreenSetting.rawValue) notificationCenter=\(settings.notificationCenterSetting.rawValue)")
      }
    }
    DispatchQueue.main.async {
      NSLog("[push-diag] calling registerForRemoteNotifications")
      application.registerForRemoteNotifications()
    }
  }

  // MARK: PKPushRegistryDelegate

  func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) {
    let token = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
    NSLog("[push-diag] PKPushRegistry didUpdate token (len=\(pushCredentials.token.count) prefix=\(token.prefix(16)))")
    NotificationCenter.default.post(
      name: NSNotification.Name("VoIPTokenReceived"),
      object: nil,
      userInfo: ["token": token]
    )
  }

  func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
    NSLog("[push-diag] PKPushRegistry didInvalidatePushTokenFor type=\(type.rawValue)")
  }

  func pushRegistry(
    _ registry: PKPushRegistry,
    didReceiveIncomingPushWith payload: PKPushPayload,
    for type: PKPushType,
    completion: @escaping () -> Void
  ) {
    guard type == .voIP else { completion(); return }

    // iOS will kill the app and revoke VoIP push entitlement if we do not
    // report a CallKit call before this method returns. Report first, then
    // do any remaining work.
    let dict = payload.dictionaryPayload
    let roomId = dict["room_id"] as? String ?? ""

    // Our patched Sygnal hoists the caller's display name and call-type flag
    // to top-level fields ("caller_name", "is_video") on .voip-topic pushes.
    // The legacy aps.alert.loc-args/loc-key fields are kept as a fallback in
    // case the patch ever gets reverted on the server.
    let aps = dict["aps"] as? [String: Any]
    let alert = aps?["alert"] as? [String: Any]
    let locArgs = alert?["loc-args"] as? [String]
    let locKey = alert?["loc-key"] as? String

    // Strip "@alice:matrix.example.com" → "alice". Sygnal falls back to the
    // raw user id when no display name is set on the account.
    func shortName(_ raw: String) -> String {
      var s = raw
      if let colon = s.firstIndex(of: ":") { s = String(s[..<colon]) }
      if s.hasPrefix("@") { s.removeFirst() }
      return s.isEmpty ? raw : s
    }
    let callerName: String = {
      if let name = dict["caller_name"] as? String, !name.isEmpty { return shortName(name) }
      if let name = locArgs?.first, !name.isEmpty { return shortName(name) }
      return "Asphalon Caller"
    }()
    let isVideo: Bool = {
      if let v = dict["is_video"] as? Bool { return v }
      if locKey == "VIDEO_CALL_FROM_USER" { return true }
      return false
    }()
    let uuid = UUID()

    let update = CXCallUpdate()
    update.remoteHandle = CXHandle(type: .generic, value: callerName)
    update.localizedCallerName = callerName
    update.hasVideo = isVideo
    update.supportsHolding = false
    update.supportsGrouping = false
    update.supportsUngrouping = false
    update.supportsDTMF = false

    pendingCalls[uuid] = roomId

    callProvider?.reportNewIncomingCall(with: uuid, update: update) { error in
      if let error = error {
        print("[CallKit] reportNewIncomingCall failed: \(error)")
        self.pendingCalls.removeValue(forKey: uuid)
      } else {
        // Tell JS so it can match the call when matrix-js-sdk delivers the
        // m.call.invite via sync (may arrive a few seconds after this push).
        NotificationCenter.default.post(
          name: NSNotification.Name("CallKitIncoming"),
          object: nil,
          userInfo: [
            "uuid": uuid.uuidString,
            "roomId": roomId,
            "callerName": callerName,
            "isVideo": isVideo,
          ]
        )
      }
      completion()
    }
  }

  // MARK: CXProviderDelegate

  func providerDidReset(_ provider: CXProvider) {
    pendingCalls.removeAll()
    NotificationCenter.default.post(name: NSNotification.Name("CallKitReset"), object: nil)
  }

  func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    let roomId = pendingCalls[action.callUUID] ?? ""
    NotificationCenter.default.post(
      name: NSNotification.Name("CallKitAnswered"),
      object: nil,
      userInfo: ["uuid": action.callUUID.uuidString, "roomId": roomId]
    )
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    let roomId = pendingCalls[action.callUUID] ?? ""
    pendingCalls.removeValue(forKey: action.callUUID)
    NotificationCenter.default.post(
      name: NSNotification.Name("CallKitEnded"),
      object: nil,
      userInfo: ["uuid": action.callUUID.uuidString, "roomId": roomId]
    )
    action.fulfill()
  }

  // react-native-webrtc activates the audio session itself, but CallKit must
  // be informed when the session is hot so it can route audio correctly.
  func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
    NotificationCenter.default.post(name: NSNotification.Name("CallKitAudioActivated"), object: nil)
  }

  func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
    NotificationCenter.default.post(name: NSNotification.Name("CallKitAudioDeactivated"), object: nil)
  }

  // MARK: APNs Remote Notifications

  func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
  ) {
    let token = deviceToken.map { String(format: "%02x", $0) }.joined()
    NSLog("[push-diag] didRegisterForRemoteNotifications APNs token (len=\(deviceToken.count) prefix=\(token.prefix(16)))")
    NotificationCenter.default.post(
      name: NSNotification.Name("APNsTokenReceived"),
      object: nil,
      userInfo: ["token": token]
    )
  }

  func application(
    _ application: UIApplication,
    didFailToRegisterForRemoteNotificationsWithError error: Error
  ) {
    NSLog("[push-diag] didFailToRegisterForRemoteNotifications: \(error.localizedDescription)")
  }
}

// MARK: UNUserNotificationCenterDelegate

extension AppDelegate: UNUserNotificationCenterDelegate {
  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    // iOS 14+ split the deprecated .alert into .banner (top-of-screen) and
    // .list (Notification Center entry). Returning both is the canonical
    // setting for messenger apps so the user can scroll back through anything
    // they missed.
    completionHandler([.banner, .list, .sound, .badge])
  }
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func fabricEnabled() -> Bool {
    return false
  }

  override func turboModuleEnabled() -> Bool {
    return false
  }

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
