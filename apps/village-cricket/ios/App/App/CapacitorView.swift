import SwiftUI
import Capacitor
import WebKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GameViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

// Tells the game when this iPad app runs on a Mac, so that the player totals can show Macs on their own (played.js).
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        guard ProcessInfo.processInfo.isiOSAppOnMac else { return }
        webView?.configuration.userContentController.addUserScript(WKUserScript(source: "window.ON_MAC = true", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
}
