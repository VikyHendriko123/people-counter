import 'package:another_flushbar/flushbar.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/svg.dart';
import 'package:jwt_decoder/jwt_decoder.dart';
import 'package:people_counter_application/components/colors.dart';
import 'package:people_counter_application/services/auth_service.dart';
import 'package:people_counter_application/services/device_info_service.dart';
import 'package:shared_preferences/shared_preferences.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with SingleTickerProviderStateMixin{
  late AnimationController _controller;
  late Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
    );

    _animation = CurvedAnimation(parent: _controller, curve: Curves.easeInOut);
    _controller.forward();

    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersive);
    Future.delayed(const Duration(seconds: 3), () => {
      checkAuth()
    });
  }

  @override
  void dispose() {
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.manual, overlays: SystemUiOverlay.values);
    _controller.dispose();
    super.dispose();
  }

  Future<void> checkAuth() async {
    final prefs = await SharedPreferences.getInstance();

    try {
      final response = await AuthService().isAuth(await DeviceInfoService.getDeviceId());
      if(!mounted) return;

      if (response['success'] == true && response['status'] == 200) {
        SchedulerBinding.instance.addPostFrameCallback((_) {
          _sendNotification("Welcome Back", true).show(context);
        });

        Navigator.pushReplacementNamed(context, '/home');
      } else if (response['success'] == false && response['status'] == 400) {
        await refreshToken();
      } else if (response['success'] == false && response['status'] == 401) {
        prefs.remove('token');
        prefs.remove('cookies');
        prefs.remove('user');

        SchedulerBinding.instance.addPostFrameCallback((_) {
          _sendNotification(response["message"], response["success"]).show(context);
        });

        Navigator.pushReplacementNamed(context, '/login');
      }
    } catch (e) {
      prefs.remove('token');
      prefs.remove('cookies');
      prefs.remove('user');

      SchedulerBinding.instance.addPostFrameCallback((_) {
        _sendNotification('Something went wrong', false).show(context);
      });

      if (mounted){
        Navigator.pushReplacementNamed(context, '/login');
      }
    }
  }

  Future<void> refreshToken() async{
    final prefs = await SharedPreferences.getInstance();
    final refreshToken = prefs.getString('refreshToken');   
    
    // Refresh Token null
    if (refreshToken == null) {
      prefs.remove('token');
      prefs.remove('cookies');
      prefs.remove('user');

      if (mounted) Navigator.pushReplacementNamed(context, '/login');
    // Refresh Token is valid
    } else if (!JwtDecoder.isExpired(refreshToken)) {
      final response = await AuthService().refreshToken();
      if (!mounted) return;

      if (response['success']) {
        SchedulerBinding.instance.addPostFrameCallback((_) {
          _sendNotification("Welcome Back", true).show(context);
        });

        Navigator.pushReplacementNamed(context, "/home");
      } else {
        prefs.remove('token');
        prefs.remove('cookies');
        prefs.remove('user');

        SchedulerBinding.instance.addPostFrameCallback((_) {
          _sendNotification(response['message'], false).show(context);
        });

        Navigator.pushReplacementNamed(context, '/login');
      }
    // Refresh token expired
    } else {
      prefs.remove('token');
      prefs.remove('cookies');
      prefs.remove('user');

      SchedulerBinding.instance.addPostFrameCallback((_) {
        _sendNotification('Session Expired', false).show(context);
      });

      if (mounted) {
        Navigator.pushReplacementNamed(context, '/login');
      }
    }
  }

  Flushbar<dynamic> _sendNotification(String message, bool success) {
    return Flushbar(
      message: message,
      flushbarPosition: FlushbarPosition.TOP,
      reverseAnimationCurve: Curves.decelerate,
      forwardAnimationCurve: Curves.decelerate,
      duration: const Duration(seconds: 3),
      backgroundColor: success ? Colors.blue : Colors.red,
      margin: const EdgeInsets.all(8),
      borderRadius: BorderRadius.circular(8),
    );
  }


  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [AppColors.primary, AppColors.secondary],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            ScaleTransition(
              scale: _animation,
              child: SvgPicture.asset(
                "assets/icons/Logo-Visitor_Counter-white.svg",
                width: 150.0,
                height: 150.0,
              ),
            ),
            const SizedBox(height: 30.0),
            Text('AI-powered visitor counting for smarter spaces.', 
              style: Theme.of(context).textTheme.headlineLarge?.copyWith(
                color: Colors.white, 
                fontWeight: FontWeight.w600, 
                fontFamily: 'Poppins',
                fontSize: 14.0
              )
            ),
            const SizedBox(height: 30.0),
            const CircularProgressIndicator(
              color: Colors.white,
              strokeWidth: 2.0,
            )
          ],
        ),
      ),
    );
  }
}