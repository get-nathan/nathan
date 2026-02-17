import Foundation
import OSLog

private let helpersLogger = Logger(subsystem: "nathan.widget", category: "Helpers")

func formatCompactCount(_ value: Int) -> String {
    let absValue = abs(value)
    let sign = value < 0 ? "-" : ""
    let formatter = NumberFormatter()
    formatter.numberStyle = .decimal
    formatter.usesGroupingSeparator = false
    formatter.minimumFractionDigits = 0
    formatter.maximumFractionDigits = 1
    
    var scaled: Double = Double(absValue)
    var suffix = ""
    if absValue >= 1_000_000_000 {
        scaled = Double(absValue) / 1_000_000_000.0
        suffix = "B"
    } else if absValue >= 1_000_000 {
        scaled = Double(absValue) / 1_000_000.0
        suffix = "M"
    } else if absValue >= 1_000 {
        scaled = Double(absValue) / 1_000.0
        suffix = "K"
    } else {
        return "\(value)"
    }
    let numberString = formatter.string(from: NSNumber(value: scaled)) ?? String(format: "%.1f", scaled)
    return "\(sign)\(numberString)\(suffix)"
}

func getAppDeepLink(connectionId: String?, path: String) -> String {
    guard let connectionId = connectionId else {
        return "n8n://"
    }
    
    if let sharedDefaults = UserDefaults(suiteName: appGroupName) {
        let isSubscribed = sharedDefaults.bool(forKey: isSubscribedKey)
        
        if isSubscribed {
            let separator = path.contains("?") ? "&" : "?"
            return "n8n://\(path)\(separator)_widgetConnectionId=\(connectionId)"
        }
    }
    
    return "n8n://?showPaywall=1"
}

func formatRelativeTime(_ isoDateString: String?) -> String? {
    guard let dateString = isoDateString else { return nil }
    
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    
    guard let date = formatter.date(from: dateString) else {
        formatter.formatOptions = [.withInternetDateTime]
        guard let date = formatter.date(from: dateString) else { return nil }
        return relativeString(from: date)
    }
    
    return relativeString(from: date)
}

private func relativeString(from date: Date) -> String {
    let now = Date()
    let interval = now.timeIntervalSince(date)
    
    if interval < 60 {
        return "just now"
    } else if interval < 3600 {
        let minutes = Int(interval / 60)
        return "\(minutes)m ago"
    } else if interval < 86400 {
        let hours = Int(interval / 3600)
        return "\(hours)h ago"
    } else if interval < 604800 {
        let days = Int(interval / 86400)
        return "\(days)d ago"
    } else {
        let weeks = Int(interval / 604800)
        return "\(weeks)w ago"
    }
}
