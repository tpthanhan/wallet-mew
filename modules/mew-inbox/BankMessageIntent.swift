import AppIntents
import MewInbox

struct BankMessageIntent: AppIntent {
  static var title: LocalizedStringResource = "Wallet Mew · Bank SMS → Draft"
  static var openAppWhenRun = false

  @Parameter(title: "SMS") var message: String

  func perform() async throws -> some IntentResult & ReturnsValue<Bool> {
    .result(value: try BankInbox.capture(message))
  }
}
