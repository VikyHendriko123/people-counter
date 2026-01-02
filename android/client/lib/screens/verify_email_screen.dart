import 'dart:async';
import 'package:another_flushbar/flushbar.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter_pin_code_fields/flutter_pin_code_fields.dart';
import 'package:loading_animation_widget/loading_animation_widget.dart';
import 'package:people_counter_application/services/auth_service.dart';
import 'package:people_counter_application/services/device_info_service.dart';

class VerifyEmailScreen extends StatefulWidget{
  const VerifyEmailScreen({super.key});

  @override
  State<VerifyEmailScreen> createState() => _VerifyEmailScreenState();
}

class _VerifyEmailScreenState extends State<VerifyEmailScreen>{
  final _authService = AuthService();
  String _otp = "";
  bool _isLoading = false;

  Future<void> _verfiyEmail() async {
    if (_otp.length < 6){
      _notification({"success": false, "message": "Please enter a valid 6-digit OTP"}).show(context);
      return;
    }
    
    try {
      setState(() => _isLoading = true);
      final response = await _authService.verifyEmail(_otp, await DeviceInfoService.getDeviceId());

      SchedulerBinding.instance.addPostFrameCallback((_) {
        _notification(response).show(context);
      });
      
      if(response['success'] == true && mounted){
        Navigator.pushReplacementNamed(context, '/home');
      } 
    } catch (e) {
      if (mounted){
        _notification({"success": false, "message": "Failed to verify email"}).show(context);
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
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24.0),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Header
                  const Text('Verify Email', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 10),
                  const Text('Enter the 6-digit OTP sent to your email to verify your account'),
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

                  // Button Verify
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _isLoading ? null : _verfiyEmail,
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                        backgroundColor: Colors.blue,
                        foregroundColor: Colors.white,
                      ),
                      child: _isLoading
                          ? const SizedBox(width: 24, height: 24,child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),)
                          : const Text('Verify', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ]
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
        ]
      )
    );
  }
}