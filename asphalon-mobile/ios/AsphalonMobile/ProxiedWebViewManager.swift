import Foundation
import WebKit
import Network
import React

// VPN browser: every page this web view loads goes through your SOCKS5 proxy.
// Set these to your own proxy server (see README, "Built-in VPN browser").
private let proxyHost = "YOUR_PROXY_IP"
private let proxyPort: UInt16 = 1080
private let proxyUser = "CHANGE_ME"
private let proxyPassword = "CHANGE_ME"

// MARK: - View Manager

@objc(ProxiedWebViewManager)
class ProxiedWebViewManager: RCTViewManager {
  override func view() -> UIView! {
    return ProxiedWebView()
  }

  override static func requiresMainQueueSetup() -> Bool {
    return true
  }
}

// MARK: - Web View

class ProxiedWebView: UIView, WKNavigationDelegate, WKUIDelegate {
  private var webView: WKWebView!
  private var progressView: UIView!

  @objc var url: String = "" {
    didSet {
      guard !url.isEmpty, let u = URL(string: url) else { return }
      webView.load(URLRequest(url: u))
    }
  }

  @objc var onNavigationChange: RCTDirectEventBlock?
  @objc var onLoadingChange: RCTDirectEventBlock?

  override init(frame: CGRect) {
    super.init(frame: frame)
    setup()
  }

  required init?(coder: NSCoder) {
    super.init(coder: coder)
    setup()
  }

  private func setup() {
    let config = WKWebViewConfiguration()

    if #available(iOS 17.0, *) {
      let host = NWEndpoint.Host(proxyHost)
      let port = NWEndpoint.Port(rawValue: proxyPort)!
      var proxy = ProxyConfiguration(socksv5Proxy: NWEndpoint.hostPort(host: host, port: port))
      proxy.applyCredential(username: proxyUser, password: proxyPassword)
      config.websiteDataStore.proxyConfigurations = [proxy]
    }

    webView = WKWebView(frame: bounds, configuration: config)
    webView.navigationDelegate = self
    webView.uiDelegate = self
    webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    webView.allowsBackForwardNavigationGestures = true
    addSubview(webView)

    // Progress bar
    progressView = UIView(frame: CGRect(x: 0, y: 0, width: 0, height: 2))
    progressView.backgroundColor = UIColor(red: 0.16, green: 0.73, blue: 0.47, alpha: 1)
    addSubview(progressView)
    bringSubviewToFront(progressView)

    webView.addObserver(self, forKeyPath: #keyPath(WKWebView.estimatedProgress), options: .new, context: nil)
  }

  override func observeValue(forKeyPath keyPath: String?, of object: Any?, change: [NSKeyValueChangeKey: Any]?, context: UnsafeMutableRawPointer?) {
    if keyPath == #keyPath(WKWebView.estimatedProgress) {
      let progress = webView.estimatedProgress
      UIView.animate(withDuration: 0.1) {
        self.progressView.frame = CGRect(x: 0, y: 0, width: self.bounds.width * progress, height: 2)
      }
      if progress >= 1.0 {
        UIView.animate(withDuration: 0.3, delay: 0.2) {
          self.progressView.alpha = 0
        } completion: { _ in
          self.progressView.frame = CGRect(x: 0, y: 0, width: 0, height: 2)
          self.progressView.alpha = 1
        }
      }
    }
  }

  deinit {
    webView.removeObserver(self, forKeyPath: #keyPath(WKWebView.estimatedProgress))
  }

  // MARK: - JS interface for RN

  @objc func goBack() { webView.goBack() }
  @objc func goForward() { webView.goForward() }
  @objc func reload() { webView.reload() }

  // MARK: - WKNavigationDelegate

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    onNavigationChange?([
      "url": webView.url?.absoluteString ?? "",
      "title": webView.title ?? "",
      "canGoBack": webView.canGoBack,
      "canGoForward": webView.canGoForward,
      "loading": false,
    ])
    onLoadingChange?(["loading": false])
  }

  func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
    onLoadingChange?(["loading": true])
  }

  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
    onLoadingChange?(["loading": false])
  }

  func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    decisionHandler(.allow)
    onNavigationChange?([
      "url": navigationAction.request.url?.absoluteString ?? "",
      "title": webView.title ?? "",
      "canGoBack": webView.canGoBack,
      "canGoForward": webView.canGoForward,
      "loading": true,
    ])
  }

  // Open new tabs in same view
  func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
    if let url = navigationAction.request.url {
      webView.load(URLRequest(url: url))
    }
    return nil
  }
}
