import Foundation
import React
import AVFoundation
import CallKit
import UIKit
import UserNotifications

@objc(VoIPBridge)
class VoIPBridge: RCTEventEmitter {

  private var hasListeners = false
  private var pendingVoIPToken: String?
  private var pendingAPNsToken: String?
  // Cold-start: VoIP push wakes the app and CallKit fires before JS is alive.
  // Buffer until the JS listener attaches.
  private var pendingCallKitEvents: [(name: String, body: [String: Any])] = []

  override init() {
    super.init()
    setupListeners()
  }

  private func setupListeners() {
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(onVoIPToken(_:)),
      name: NSNotification.Name("VoIPTokenReceived"),
      object: nil
    )
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(onAPNsToken(_:)),
      name: NSNotification.Name("APNsTokenReceived"),
      object: nil
    )
    NotificationCenter.default.addObserver(
      self, selector: #selector(forwardCallKitEvent(_:)),
      name: NSNotification.Name("CallKitIncoming"), object: nil
    )
    NotificationCenter.default.addObserver(
      self, selector: #selector(forwardCallKitEvent(_:)),
      name: NSNotification.Name("CallKitAnswered"), object: nil
    )
    NotificationCenter.default.addObserver(
      self, selector: #selector(forwardCallKitEvent(_:)),
      name: NSNotification.Name("CallKitEnded"), object: nil
    )
  }

  @objc func forwardCallKitEvent(_ notification: NSNotification) {
    guard let info = notification.userInfo as? [String: Any] else { return }
    let name: String
    switch notification.name.rawValue {
      case "CallKitIncoming": name = "callKitIncoming"
      case "CallKitAnswered": name = "callKitAnswered"
      case "CallKitEnded": name = "callKitEnded"
      default: return
    }
    if hasListeners {
      sendEvent(withName: name, body: info)
    } else {
      pendingCallKitEvents.append((name: name, body: info))
    }
  }

  // Called when JS adds the first event listener — flush any cached tokens.
  override func startObserving() {
    hasListeners = true
    if let token = pendingVoIPToken {
      sendEvent(withName: "voipTokenReceived", body: ["token": token])
      pendingVoIPToken = nil
    }
    if let token = pendingAPNsToken {
      sendEvent(withName: "apnsTokenReceived", body: ["token": token])
      pendingAPNsToken = nil
    }
    for event in pendingCallKitEvents {
      sendEvent(withName: event.name, body: event.body)
    }
    pendingCallKitEvents.removeAll()
  }

  override func stopObserving() {
    hasListeners = false
  }

  @objc func onVoIPToken(_ notification: NSNotification) {
    guard let token = notification.userInfo?["token"] as? String else { return }
    if hasListeners {
      sendEvent(withName: "voipTokenReceived", body: ["token": token])
    } else {
      pendingVoIPToken = token
    }
  }

  @objc func onAPNsToken(_ notification: NSNotification) {
    guard let token = notification.userInfo?["token"] as? String else { return }
    if hasListeners {
      sendEvent(withName: "apnsTokenReceived", body: ["token": token])
    } else {
      pendingAPNsToken = token
    }
  }

  override func supportedEvents() -> [String]! {
    return [
      "voipTokenReceived",
      "apnsTokenReceived",
      "callKitIncoming",
      "callKitAnswered",
      "callKitEnded",
    ]
  }

  // MARK: CallKit driver methods (called from JS)

  /// Called once the matrix call has actually connected, so CallKit shows the
  /// "connected" state and starts the call timer.
  @objc func reportCallConnected(_ uuidString: String) {
    guard let uuid = UUID(uuidString: uuidString) else { return }
    let provider = (UIApplication.shared.delegate as? AppDelegate)?.callProvider
    provider?.reportOutgoingCall(with: uuid, connectedAt: Date())
  }

  /// Returns the current iOS notification permission state to JS so the UI
  /// can surface a "Notifications disabled — fix in Settings" banner.
  @objc func getNotificationStatus(_ resolve: @escaping RCTPromiseResolveBlock,
                                   rejecter reject: @escaping RCTPromiseRejectBlock) {
    UNUserNotificationCenter.current().getNotificationSettings { settings in
      let statusName: String
      switch settings.authorizationStatus {
        case .notDetermined: statusName = "notDetermined"
        case .denied:        statusName = "denied"
        case .authorized:    statusName = "authorized"
        case .provisional:   statusName = "provisional"
        case .ephemeral:     statusName = "ephemeral"
        @unknown default:    statusName = "unknown"
      }
      let enabled: (UNNotificationSetting) -> Bool = { $0 == .enabled }
      resolve([
        "status": statusName,
        "alert": enabled(settings.alertSetting),
        "sound": enabled(settings.soundSetting),
        "badge": enabled(settings.badgeSetting),
        "lockScreen": enabled(settings.lockScreenSetting),
        "notificationCenter": enabled(settings.notificationCenterSetting),
      ] as [String: Any])
    }
  }

  /// Returns the actual aps-environment the running build is signed for, as
  /// determined by reading embedded.mobileprovision at launch. JS uses this
  /// to pick the matching sandbox vs production pusher app_id — neither
  /// __DEV__ nor the build configuration alone is sufficient because Xcode
  /// can sign a Release build with a development profile and vice versa.
  @objc func getAPSEnvironment(_ resolve: @escaping RCTPromiseResolveBlock,
                               rejecter reject: @escaping RCTPromiseRejectBlock) {
    resolve([
      "apsEnvironment": AppDelegate.apsEnvironment,
      "teamId": AppDelegate.signingTeamId,
    ] as [String: Any])
  }

  /// Open iOS Settings to this app's notification settings page so the user
  /// can flip the toggle without hunting through Settings themselves.
  @objc func openAppSettings() {
    DispatchQueue.main.async {
      if let url = URL(string: UIApplication.openSettingsURLString) {
        UIApplication.shared.open(url, options: [:], completionHandler: nil)
      }
    }
  }

  /// Refresh the caller name / video flag shown on the CallKit screen. Called
  /// from JS once matrix-js-sdk has resolved the opponent's display name.
  @objc func updateCallKitName(_ uuidString: String, name: String, isVideo: Bool) {
    guard let uuid = UUID(uuidString: uuidString) else { return }
    let provider = (UIApplication.shared.delegate as? AppDelegate)?.callProvider
    let update = CXCallUpdate()
    update.remoteHandle = CXHandle(type: .generic, value: name)
    update.localizedCallerName = name
    update.hasVideo = isVideo
    provider?.reportCall(with: uuid, updated: update)
  }

  /// Tell CallKit the call ended so the system UI dismisses. Reason is one of
  /// "remoteEnded", "declinedElsewhere", "failed", "unanswered".
  @objc func endCallKitCall(_ uuidString: String, reason: String) {
    guard let uuid = UUID(uuidString: uuidString) else { return }
    let appDelegate = UIApplication.shared.delegate as? AppDelegate
    let provider = appDelegate?.callProvider
    let cxReason: CXCallEndedReason
    switch reason {
      case "declinedElsewhere": cxReason = .declinedElsewhere
      case "answeredElsewhere": cxReason = .answeredElsewhere
      case "failed":            cxReason = .failed
      case "unanswered":        cxReason = .unanswered
      default:                  cxReason = .remoteEnded
    }
    provider?.reportCall(with: uuid, endedAt: Date(), reason: cxReason)
    appDelegate?.pendingCalls.removeValue(forKey: uuid)
  }

  @objc func setBadgeCount(_ count: NSNumber) {
    // applicationIconBadgeNumber is deprecated in iOS 17. Use the modern
    // UNUserNotificationCenter API on iOS 16+ and fall back on older OSes.
    if #available(iOS 16.0, *) {
      UNUserNotificationCenter.current().setBadgeCount(count.intValue) { _ in }
    } else {
      DispatchQueue.main.async {
        UIApplication.shared.applicationIconBadgeNumber = count.intValue
      }
    }
  }

  @objc func requestMicPermission(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
    AVAudioSession.sharedInstance().requestRecordPermission { granted in
      resolve(granted)
    }
  }

  @objc func resetAudioSession() {
    // Deactivate and reactivate the audio session with recorder-compatible settings.
    // Required after react-native-webrtc takes over the session during a call.
    DispatchQueue.main.async {
      let session = AVAudioSession.sharedInstance()
      do {
        try session.setActive(false, options: .notifyOthersOnDeactivation)
        try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth])
        try session.setActive(true)
      } catch {
        // Non-fatal: recorder will attempt its own session setup
      }
    }
  }

  @objc override static func requiresMainQueueSetup() -> Bool {
    return true
  }
}
