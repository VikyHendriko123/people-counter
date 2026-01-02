import 'package:another_flushbar/flushbar.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:loading_animation_widget/loading_animation_widget.dart';
import 'package:people_counter_application/services/auth_service.dart';
import 'package:people_counter_application/services/device_info_service.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();
  final AuthService _authService = AuthService();
  bool _showPassword = false;
  bool _isLoading = false;
  bool _isHovering = false;

  Future<void> _login() async {
    setState(() => _isLoading = true);
    
    try {
      final responseLogin = await _authService.login(_emailController.text, _passwordController.text);
      
      if (responseLogin['success'] == true) {
        final responseOtp = await _authService.sendVerifyOtp(await DeviceInfoService.getDeviceId());
        if(!mounted) return;
      
        if(responseOtp['success'] == true && responseOtp['isVerified'] == false) {
          SchedulerBinding.instance.addPostFrameCallback((_) {
            _notification(responseOtp).show(context);
          });
          Navigator.pushNamed(context, '/verify-email');
        } else if(responseOtp['success'] == true && responseOtp['isVerified'] == true){
          SchedulerBinding.instance.addPostFrameCallback((_) {
            _notification(responseOtp).show(context);
          });
          Navigator.pushReplacementNamed(context, '/home');
        } else {
          _notification(responseOtp).show(context);
        }
      } else {
        if (mounted){
          _notification(responseLogin).show(context);
        }
      } 
    } catch (e) {
      if (mounted){
         _notification({"success": false, "message": "Failed to login"}).show(context);
      }
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Flushbar<dynamic> _notification(Map<String, dynamic> response) {
    return Flushbar(
      message: response['message'],
      flushbarPosition: FlushbarPosition.TOP,
      reverseAnimationCurve: Curves.decelerate,
      forwardAnimationCurve: Curves.decelerate,
      duration: const Duration(seconds: 3),
      backgroundColor: response['success'] == true ? Colors.blue : Colors.red,
      margin: const EdgeInsets.all(8),
      borderRadius: BorderRadius.circular(8),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      resizeToAvoidBottomInset: true,
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          SingleChildScrollView(
            padding: EdgeInsets.only(
              left: 24.0,
              right: 24.0,
              top: MediaQuery.of(context).padding.top + 200.0,
              bottom: 16.0,
            ),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start, 
                children: [
                  const Text('Login', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 10),
                  const Text('Fill the form below to login to your account'),
                  const SizedBox(height: 40),
              
                  // Email Textfield
                  TextField(
                    controller: _emailController,
                    cursorColor: Colors.blue,
                    decoration: InputDecoration(
                        labelText: 'Email', 
                        labelStyle: const TextStyle(color: Colors.grey),
                        floatingLabelStyle: const TextStyle(color: Colors.black),
                        border: const OutlineInputBorder(),
                        focusedBorder: OutlineInputBorder(
                          borderSide: const BorderSide(color: Colors.blue, width: 2.0),
                          borderRadius: BorderRadius.circular(2.0)
                        ),
                      ),
                    keyboardType: TextInputType.emailAddress,
                  ),
                  const SizedBox(height: 20),
              
                  // Password Textfield
                  TextField(
                    controller: _passwordController,
                    cursorColor: Colors.blue,
                    decoration: InputDecoration(
                      labelText: 'Password',
                      labelStyle: const TextStyle(color: Colors.grey),
                      border: const OutlineInputBorder(),
                      floatingLabelStyle: const TextStyle(color: Colors.black),
                      focusedBorder: OutlineInputBorder(
                        borderSide: const BorderSide(color: Colors.blue, width: 2.0),
                        borderRadius: BorderRadius.circular(2.0),
                      ),
                      suffixIcon: IconButton(
                        icon: Icon(_showPassword ? Icons.visibility : Icons.visibility_off),
                        onPressed: () {
                          setState(() {
                            _showPassword = !_showPassword;
                          });
                        },
                      ),
                    ),
                    obscureText: !_showPassword,
                  ),
                  const SizedBox(height: 10),
              
                  // Forgot Password
                  Align(
                    alignment: Alignment.centerRight,
                    child: MouseRegion(
                      cursor: SystemMouseCursors.click,
                      onEnter: (_) => setState(() => _isHovering = true),
                      onExit: (_) => setState(() => _isHovering = false),
                      child: TextButton(
                        onPressed: () => Navigator.pushNamed(context, '/forgot-password'),
                        style: TextButton.styleFrom(
                          disabledBackgroundColor: Colors.transparent,
                          splashFactory: NoSplash.splashFactory
                        ),
                        child: Text(
                          'Forgot Password?',
                          style: TextStyle(
                            color: Colors.blueAccent,
                            decoration: _isHovering ? TextDecoration.underline : TextDecoration.none,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
              
                  // Button
                  SizedBox(
                    width: double.infinity, 
                    child: ElevatedButton(
                      onPressed: _isLoading ? null : _login,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.blue,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 4.0),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(6.0)
                        )
                      ),
                      child: const Text('Login', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (_isLoading)
            Container(
              color: Colors.black.withValues(alpha: 0.5), 
              child: Center(
                child: LoadingAnimationWidget.threeArchedCircle(
                  color: Colors.blueAccent,
                  size: 100,
                ),
              ),
            ),
        ],
      )
    );
  }
}
