# Flutter
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }

# Dio (penting)
-keep class okhttp3.** { *; }
-dontwarn okhttp3.**
-keep class okio.** { *; }
-dontwarn okio.**
-keep class retrofit2.** { *; }
-dontwarn retrofit2.**
-keepattributes Signature
-keepattributes Exceptions
-dontwarn javax.annotation.**

# Device Info Plus
-keep class com.example.device_info_plus.** { *; }
-dontwarn com.example.device_info_plus.**

# Shared Preferences
-keep class androidx.preference.** { *; }

# Flutter Riverpod & Hooks
-keep class **.riverpod.** { *; }
-keep class **.hooks_riverpod.** { *; }

# intl (kadang generate class dinamis)
-keep class intl.** { *; }
-dontwarn intl.**

# Notification (flutter_local_notifications)
-keep class com.dexterous.flutterlocalnotifications.** { *; }
-dontwarn com.dexterous.flutterlocalnotifications.**

# Path provider, permission handler, open_filex, gallery saver, etc.
-keep class io.flutter.plugins.** { *; }
-dontwarn io.flutter.plugins.**

# Needed for json serialization
-keep class *.model.** { *; }
-keep class * extends java.util.List

# Custom classes (jaga-jaga)
-keep class com.example.people_counter_application.** { *; }

# Optional untuk debug
-dontwarn sun.misc.**
