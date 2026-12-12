import ExpoModulesCore
import Foundation
import CryptoKit

public enum BankInbox {
  private static let defaults = UserDefaults.standard
  private static let lock = NSLock()
  private static let configKey = "mew.bank.config"
  static let changed = Notification.Name("MewBankDraftChanged")

  private struct Config: Codable {
    let owner: String
    let routes: [String:String]
    let pattern: String
    let reject: String
  }
  private struct Draft: Codable {
    let id: String
    let sourceId: String
    let amount: Int64
    let income: Bool
    let time: Int64
  }
  private struct Snapshot: Codable {
    let granted: Bool
    let routes: [String:String]
    let drafts: [Draft]
  }
  private static func config() throws -> Config? {
    guard let data = defaults.data(forKey: configKey) else { return nil }
    return try JSONDecoder().decode(Config.self, from: data)
  }
  private static func pending(_ owner: String) throws -> [Draft] {
    guard let data = defaults.data(forKey: "mew.queue.\(owner)") else { return [] }
    return try JSONDecoder().decode([Draft].self, from: data)
  }
  static func configure(_ json: String) throws {
    lock.lock(); defer { lock.unlock() }
    if json == "{}" { defaults.removeObject(forKey: configKey); return }
    let data = Data(json.utf8)
    _ = try JSONDecoder().decode(Config.self, from: data)
    defaults.set(data, forKey: configKey)
  }
  static func snapshot(_ owner: String) throws -> String {
    lock.lock(); defer { lock.unlock() }
    let current = try config()
    let routes = current?.owner == owner ? current?.routes ?? [:] : [:]
    let value = Snapshot(granted: true, routes: routes, drafts: try pending(owner))
    return String(decoding: try JSONEncoder().encode(value), as: UTF8.self)
  }
  static func remove(_ owner: String, _ id: String) throws {
    lock.lock(); defer { lock.unlock() }
    let items = try pending(owner).filter { $0.id != id }
    defaults.set(try JSONEncoder().encode(items), forKey: "mew.queue.\(owner)")
  }
  public static func capture(_ text: String) throws -> Bool {
    lock.lock(); defer { lock.unlock() }
    guard text.utf16.count <= 2048, let active = try config(), let source = active.routes["sms"] else { return false }
    let range = NSRange(text.startIndex..., in: text)
    let reject = try NSRegularExpression(pattern: active.reject, options: .caseInsensitive)
    guard reject.firstMatch(in: text, range: range) == nil else { return false }
    let parser = try NSRegularExpression(pattern: active.pattern, options: .caseInsensitive)
    let matches = parser.matches(in: text, range: range)
    guard matches.count == 1, let match = matches.first,
      let sign = Range(match.range(at: 1), in: text), let value = Range(match.range(at: 2), in: text),
      let amount = Int64(text[value].filter { $0.isNumber }), (1...99_999_999_999_999).contains(amount) else { return false }
    let fingerprint = Data(SHA256.hash(data: Data(text.utf8))).base64EncodedString()
    let seenKey = "mew.seen.\(active.owner)"
    let now = Date().timeIntervalSince1970
    var seen = (defaults.dictionary(forKey: seenKey) as? [String:Double] ?? [:]).filter { now - $0.value < 60 }
    guard seen[fingerprint] == nil else { return false }
    var drafts = try pending(active.owner)
    guard drafts.count < 100 else { return false }
    drafts.append(Draft(id: UUID().uuidString, sourceId: source, amount: amount, income: text[sign] == "+", time: Int64(now * 1000)))
    defaults.set(try JSONEncoder().encode(drafts), forKey: "mew.queue.\(active.owner)")
    seen[fingerprint] = now
    defaults.set(seen, forKey: seenKey)
    DispatchQueue.main.async { NotificationCenter.default.post(name: changed, object: nil) }
    return true
  }
}

public class MewInboxModule: Module {
  private var observer: NSObjectProtocol?
  public func definition() -> ModuleDefinition {
    Name("MewInbox")
    Events("changed")
    OnStartObserving {
      self.observer = NotificationCenter.default.addObserver(forName: BankInbox.changed, object: nil, queue: .main) { [weak self] _ in
        self?.sendEvent("changed")
      }
    }
    OnStopObserving {
      if let observer = self.observer { NotificationCenter.default.removeObserver(observer) }
      self.observer = nil
    }
    Function("configure") { (json: String) in try BankInbox.configure(json) }
    Function("snapshot") { (owner: String) in try BankInbox.snapshot(owner) }
    Function("remove") { (owner: String, id: String) in try BankInbox.remove(owner, id) }
  }
}
