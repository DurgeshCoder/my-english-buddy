# kotlinx.serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers class kotlinx.serialization.json.** { *** Companion; }
-keep,includedescriptorclasses class com.myenglishbuddy.app.**$$serializer { *; }
-keepclassmembers class com.myenglishbuddy.app.** { *** Companion; }
-keepclasseswithmembers class com.myenglishbuddy.app.** { kotlinx.serialization.KSerializer serializer(...); }
# Credential Manager / Google ID
-if class androidx.credentials.CredentialManager
-keep class androidx.credentials.playservices.** { *; }
