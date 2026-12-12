Pod::Spec.new do |s|
  s.name = 'MewInbox'
  s.version = '1.0.0'
  s.summary = 'Wallet Mew local bank draft inbox'
  s.license = 'Proprietary'
  s.author = 'Wallet Mew'
  s.homepage = 'https://expo.dev'
  s.source = { :git => 'https://github.com/expo/expo.git' }
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = 'MewInboxModule.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
