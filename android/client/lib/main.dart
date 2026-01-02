import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:people_counter_application/helpers/file_notification_helper.dart';
import 'package:people_counter_application/screens/forgot_password_screen.dart';
import 'package:people_counter_application/screens/home_screen.dart';
import 'package:people_counter_application/screens/login_screen.dart';
import 'package:people_counter_application/screens/splash_screen.dart';
import 'package:people_counter_application/screens/verify_email_screen.dart';

void main() async{
  WidgetsFlutterBinding.ensureInitialized();
  await FileNotificationHelper.initialize();

  runApp(
    const ProviderScope(child: MainApp())
  );
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});
 
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'People Counter',
      debugShowCheckedModeBanner: false,
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate
      ],
      supportedLocales: const [
        Locale('en'),
        Locale('id'),
      ],
      initialRoute: '/',
      onGenerateRoute: (settings) {
        switch (settings.name) {
          case '/':
            return MaterialPageRoute(builder: (context) => const SplashScreen());
          case '/login':
            return MaterialPageRoute(builder: (context) => const LoginScreen());
          case '/verify-email':
            return MaterialPageRoute(builder: (context) => const VerifyEmailScreen());
          case '/forgot-password':
            return MaterialPageRoute(builder: (context) => const ForgotPasswordScreen());
          case '/home':
            return MaterialPageRoute(builder: (context) => const HomeScreen());
          default:
            return MaterialPageRoute(builder: (context) => const LoginScreen());
        }
      },
    );
  }
}
