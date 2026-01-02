import 'package:another_flushbar/flushbar.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter_pin_code_fields/flutter_pin_code_fields.dart';
import 'package:loading_animation_widget/loading_animation_widget.dart';
import 'package:people_counter_application/services/auth_service.dart';

class ForgotPasswordScreen extends StatefulWidget{
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final AuthService _authService = AuthService();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();

  String _otp = '';
  bool _isEmailSent = false;
  bool _isOtpVerified = false;
  bool _isLoading = false;
  bool _showPassword = false;

  Future<void>_sendOtp() async {
    if (_emailController.text.isEmpty) {
      return _notification({"success": false, "message": "Please enter your registered email"}).show(context);
    }

    try {
      setState(() => _isLoading = true);
      Map<String, dynamic>? response = await _authService.sendResetOtp(_emailController.text);
      if(!mounted) return;
      _notification(response).show(context);

      if (response['success'] == true) {
        setState(() => _isEmailSent = true);
      }
    } catch (e) {
      _notification({"success": false, "message": "Failed to send OTP"}).show(context);
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _verifyOtp() async{
    if (_otp.length < 6) {
      return _notification({"success": false, "message": "Please enter a valid 6-digit OTP"}).show(context);
    }

    try {
      setState(() => _isLoading = true);
      final response = await _authService.verifyResetOtp(_emailController.text, _otp);

      if(!mounted) return;
      _notification(response).show(context);

      if (response['success']) {
        setState(() => _isOtpVerified = true);
      } 
    } catch (e) {
      _notification({"success": false, "message": "Failed to verify OTP"}).show(context);
    } finally{
      setState(() => _isLoading = false);
    }
  }

  Future<void> _resetPassword() async {
    const regexPassword = r'^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9]).{8,}$';
    if (!RegExp(regexPassword).hasMatch(_passwordController.text)) {
      return _notification({"success": false, "message": "Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number."}).show(context); 
    }

    try {
      setState(() => _isLoading = true);
      final response = await _authService.resetPassword(_emailController.text, _passwordController.text);

      if (response['success']) {
        await Future.delayed(const Duration(seconds: 1)); 
        if (mounted) {
          Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
        }
        SchedulerBinding.instance.addPostFrameCallback((_) {
          _notification(response).show(context);
        });
      } 
    } catch (e) {
      if(mounted){
        _notification({"success": false, "message": "Failed to reset password"}).show(context);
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
      resizeToAvoidBottomInset: false,
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          Center(
            child: !_isEmailSent
                ? _emailInput()
                : !_isOtpVerified
                    ? _otpInput()
                    : _newPasswordInput(),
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
      ),
    );
  }

  Widget _emailInput() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24.0),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          const Text('Forgot Password', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
          const SizedBox(height: 10),
          const Text('Enter your registered email address'),
          const SizedBox(height: 40),

          // Email TextField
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

          // Button
          SizedBox(
            width: double.infinity, 
            child: ElevatedButton(
              onPressed: _sendOtp,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 4.0),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(6.0)
                )
              ),
              child: const Text('Submit', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _otpInput() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24.0),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          const Text('Reset Password OTP', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
          const SizedBox(height: 10),
          const Text('Enter the 6-digit code sent to your email'),
          const SizedBox(height: 40),

          // OTP TextField
          PinCodeFields(
            length: 6,
            fieldBorderStyle: FieldBorderStyle.square,
            borderWidth: 2.0,
            activeBorderColor: Colors.blue,
            borderRadius: BorderRadius.circular(4.0),
            padding: const EdgeInsets.symmetric(vertical: 8.0),
            keyboardType: TextInputType.number,
            onComplete: (otp) => _otp = otp,
          ),
          const SizedBox(height: 20),
          
          // Button
          SizedBox(
            width: double.infinity, 
            child: ElevatedButton(
              onPressed: _verifyOtp,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 4.0),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(6.0)
                )
              ),
              child: const Text('Submit', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _newPasswordInput() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24.0),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          const Text('New Password', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
          const SizedBox(height: 10),
          const Text('Enter the new password below'),
          const SizedBox(height: 40),

          // New Password TextField
          TextField(
            controller: _passwordController,
            cursorColor: Colors.blue,
            decoration: InputDecoration(
              labelText: 'New Password',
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
          const SizedBox(height: 20),

          SizedBox(
            width: double.infinity, 
            child: ElevatedButton(
              onPressed: _resetPassword,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 4.0),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(6.0)
                )
              ),
              child: const Text('Submit', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ),
          ),
        ],
      ),
    );
  }
}