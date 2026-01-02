import 'dart:async';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class DigitalClock extends StatefulWidget{
  const DigitalClock({super.key});

  @override
  State<DigitalClock> createState() => _DigitalClockState();
}

class _DigitalClockState extends State<DigitalClock> {
  late DateTime _datetime;
  late Timer _timer;

  @override
  void initState() {
    super.initState();
    _datetime = DateTime.now();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer){
      setState(() {
        _datetime = DateTime.now();
      });
    });
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    String formatTime = DateFormat.Hms().format(_datetime);

    return Text(
      formatTime,
      style: const TextStyle(
        fontSize: 16, 
        fontWeight: FontWeight.bold,
        fontFamily: "Digital_7",
        letterSpacing: 2.0
      ),
    );
  }
}