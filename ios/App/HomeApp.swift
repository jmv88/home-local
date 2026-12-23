// The Home app for iPhone: Home's own page in a web view (log in as usual), plus widgets and Siri. Inside the app the page
// hands over a link with a key of its own (public/iosapp.js); the widgets and Siri use only that link.
import SwiftUI
import WebKit
import WidgetKit
import AppIntents

let homeBackground = UIColor(red: 0.953, green: 0.925, blue: 0.910, alpha: 1)

@main
struct HomeApp: App {
    @Environment(\.scenePhase) private var phase
    var body: some Scene {
        WindowGroup {
            WebView(url: HomeStore.siteURL)
                .ignoresSafeArea(.container, edges: .bottom)
                .background(Color(homeBackground))
        }
        .onChange(of: phase) { _, now in
            if now == .background { WidgetCenter.shared.reloadAllTimelines() }
        }
    }
}

struct WebView: UIViewRepresentable {
    let url: URL

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.userContentController.add(context.coordinator, name: "homeApp")
        cfg.applicationNameForUserAgent = "HomeiOS/1 Mobile/15E148 Safari/604.1"
        cfg.allowsInlineMediaPlayback = true
        let w = WKWebView(frame: .zero, configuration: cfg)
        w.navigationDelegate = context.coordinator
        w.uiDelegate = context.coordinator
        w.allowsBackForwardNavigationGestures = true
        w.isOpaque = false
        w.backgroundColor = homeBackground
        w.scrollView.backgroundColor = homeBackground
        let rc = UIRefreshControl()
        rc.addTarget(context.coordinator, action: #selector(Coordinator.refresh(_:)), for: .valueChanged)
        w.scrollView.refreshControl = rc
        context.coordinator.web = w
        context.coordinator.home = url
        w.load(URLRequest(url: url))
        return w
    }

    func updateUIView(_ w: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
        weak var web: WKWebView?
        var home: URL?

        @objc func refresh(_ rc: UIRefreshControl) {
            if web?.url == nil, let home { web?.load(URLRequest(url: home)) } else { web?.reload() }
            rc.endRefreshing()
        }

        // the page gives the app its link (portal form first, then direct)
        func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
            guard let d = m.body as? [String: Any], d["type"] as? String == "link", let urls = d["urls"] as? [String], !urls.isEmpty else { return }
            Task {
                guard let ok = await HomeAPI.firstWorking(urls) else { return }
                HomeStore.hookURL = ok
                _ = try? await HomeAPI.state()
                WidgetCenter.shared.reloadAllTimelines()
                HomeShortcuts.updateAppShortcutParameters()
            }
        }

        // other sites (help pages, GitHub, map links) open in Safari
        func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let u = a.request.url, let scheme = u.scheme {
                if !["http", "https", "about", "blob", "data"].contains(scheme) { UIApplication.shared.open(u); decisionHandler(.cancel); return }
                if a.navigationType == .linkActivated, let host = u.host, let cur = w.url?.host, host != cur { UIApplication.shared.open(u); decisionHandler(.cancel); return }
            }
            decisionHandler(.allow)
        }

        func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let u = a.request.url { UIApplication.shared.open(u) }
            return nil
        }

        func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { offline(w, e) }
        func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { offline(w, e) }
        private func offline(_ w: WKWebView, _ e: Error) {
            if (e as NSError).code == NSURLErrorCancelled { return }
            let html = "<html><head><meta name=viewport content='width=device-width,initial-scale=1'></head><body style='font-family:-apple-system;background:#f3ece8;color:#333;padding:40px 24px;text-align:center'><h2>Home</h2><p>\(e.localizedDescription)</p><p>↓</p></body></html>"
            w.loadHTMLString(html, baseURL: nil)
        }

        // alert / confirm / prompt of the page
        private var top: UIViewController? {
            let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            var vc = scenes.flatMap { $0.windows }.first { $0.isKeyWindow }?.rootViewController
            while let p = vc?.presentedViewController { vc = p }
            return vc
        }
        func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
            let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
            if let top { top.present(a, animated: true) } else { completionHandler() }
        }
        func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
            let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
            if let top { top.present(a, animated: true) } else { completionHandler(false) }
        }
        func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
            let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
            a.addTextField { $0.text = defaultText }
            a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
            if let top { top.present(a, animated: true) } else { completionHandler(nil) }
        }
    }
}
