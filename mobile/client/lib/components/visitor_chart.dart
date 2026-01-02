import 'dart:math';

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

enum ChartType { bar, line, pie }

class VisitorChart extends StatelessWidget {
  final bool isChecked;
  final Map<String, dynamic> visitorData;
  final List<dynamic> visitorDataWeeklyOrMonthly;
  final String chartType;
  final String timePeriod;

  const VisitorChart({
    super.key,
    required this.isChecked,
    required this.visitorData,
    required this.visitorDataWeeklyOrMonthly,
    required this.chartType,
    required this.timePeriod,
  });

  @override
  Widget build(BuildContext context) {
    if(visitorData.isEmpty && visitorDataWeeklyOrMonthly.isEmpty){
      return const Center(
        child: Text('No data available', style: TextStyle(fontSize: 16)),
      );
    } 

    List<String> labels = [];
    List<double> visitorIn = [];
    List<double> visitorOut = [];
    List<double> visitorTotal = [];

    if (timePeriod == "Daily" && visitorData.isNotEmpty) {
      labels = List.generate(24, (i) => "$i:00");
      visitorIn = List.generate(24, (i) => 0);
      visitorOut = List.generate(24, (i) => 0);

      if (isChecked) {
        visitorIn = visitorData["visitorIn"].cast<int>() ?? List.generate(24, (i) => 0);
        visitorOut = visitorData["visitorOut"].cast<int>() ?? List.generate(24, (i) => 0);
      } else {
        visitorData["cctvData"].forEach((key, cctv) {
          for (int i = 0; i < 24; i++) {
            visitorIn[i] += cctv["visitorIn"][i].toDouble();
            visitorOut[i] += cctv["visitorOut"][i].toDouble();
          }
        });
      }
    } else if ((timePeriod == "Weekly" || timePeriod == "Monthly") && visitorDataWeeklyOrMonthly.isNotEmpty) {
      labels = visitorDataWeeklyOrMonthly.map<String>((v) => v["date"].toString()).toList();
      visitorTotal = visitorDataWeeklyOrMonthly.map<double>((v) => (v["visitorToday"]).toDouble()).toList();
    }

    if (labels.isEmpty || (visitorTotal.isEmpty && visitorIn.isEmpty && visitorOut.isEmpty)) {
      return const Center(child: Text('No data available', style: TextStyle(fontSize: 16)));
    }

    return _buildChart(chartType, timePeriod, labels, visitorIn, visitorOut, visitorTotal);
  }

   Widget _buildChart(String chartType, String timePeriod, List<String> labels,
    List<double> visitorIn, List<double> visitorOut, List<double> visitorTotal) {
    if (chartType == 'Bar' && timePeriod == 'Daily') {
      return _buildBarChartDaily(labels, visitorIn, visitorOut);
    } else if (chartType == 'Line' && timePeriod == 'Daily') {
      return _buildLineChartDaily(labels, visitorIn, visitorOut);
    } else if (chartType == 'Bar' && timePeriod != 'Daily') {
      return _buildBarChart(labels, visitorTotal);
    } else if (chartType == 'Line' && timePeriod != 'Daily') {
      return _buildLineChart(labels, visitorTotal);
    } else if (chartType == 'Pie' && timePeriod != "Daily") {
      return _buildPieChart(labels, visitorTotal);
    } else {
      return const Text("Invalid Chart Type");
    }
  }

  Widget _buildBarChartDaily(List<String> labels, List<double> data1, List<double> data2) {
    double maxData = max(
      data1.isNotEmpty ? data1.reduce(max) : 0, 
      data2.isNotEmpty ? data2.reduce(max) : 0
    );
    double roughMaxY = ((maxData / 100).ceil() * 100).toDouble();

    double interval = getDynamicInterval(roughMaxY);
    double maxY = roughMaxY + interval;

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 20),
      color: Colors.white, 
      child: SizedBox(
        height: 300,
        width: 300,
        child: BarChart(
          BarChartData(
            barTouchData: BarTouchData(
            enabled: false,
            touchTooltipData: BarTouchTooltipData(
              tooltipPadding: EdgeInsets.zero,
              tooltipMargin: 0,
              getTooltipItem: (group, groupIndex, rod, rodIndex) {
                return BarTooltipItem(
                  rod.toY.toStringAsFixed(0),
                  const TextStyle(
                    color: Colors.black,
                    fontWeight: FontWeight.bold,
                  ),
                );
              },
            ),
          ),
            titlesData: FlTitlesData(
              leftTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true, 
                  reservedSize: 40,
                  interval: interval,
                  getTitlesWidget: (value, meta) => Text(
                    value.toInt().toString(),
                    style: const TextStyle(fontSize: 10.0),
                  )
                ),
              ),
              topTitles: const AxisTitles(
                sideTitles: SideTitles(showTitles: false),
              ),
              rightTitles:const AxisTitles(
                sideTitles: SideTitles(showTitles: false),
              ),
              bottomTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  getTitlesWidget: (value, meta) => (value.toInt() >= 0 && value.toInt() < labels.length)
                    ? Text(labels[value.toInt()], style: const TextStyle(fontSize: 10))
                    : const SizedBox.shrink(),
                  interval: 1,
                  reservedSize: 20,
                ),
              ),
            ),
            borderData: FlBorderData(show: true),
            maxY: maxY,
            barGroups: List.generate(data1.length, (i) {
              return BarChartGroupData(
                x: i,
                barRods: [
                  BarChartRodData(toY: data1[i].toDouble(), color: Colors.blue, width: 8),
                  BarChartRodData(toY: data2[i].toDouble(), color: Colors.red, width: 8),
                ],
              );
            }),
          ),
        ),
      ),
    );
  }


  Widget _buildLineChartDaily(List<String> labels, List<double> data1, List<double> data2) {
     double maxData = max(
      data1.isNotEmpty ? data1.reduce(max) : 0, 
      data2.isNotEmpty ? data2.reduce(max) : 0
    );
    double roughMaxY = ((maxData / 100).ceil() * 100).toDouble();
    double interval = getDynamicInterval(roughMaxY);
    double maxY = roughMaxY + interval;

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 20),
      color: Colors.white, 
      child: SizedBox(
        height: 300,
        width: labels.length * 300,
        child: LineChart(
          LineChartData(
            minY: 0,
            titlesData: FlTitlesData(
              leftTitles: AxisTitles(
                  sideTitles: SideTitles(
                    showTitles: true, 
                    reservedSize: 40,
                    interval: interval,
                    getTitlesWidget: (value, meta) => Text(
                      value.toInt().toString(),
                      style: const TextStyle(fontSize: 10.0),
                    )
                  ),
                ),
              topTitles: const AxisTitles(
                sideTitles: SideTitles(showTitles: false),
              ), 
              rightTitles:const AxisTitles(
                sideTitles: SideTitles(showTitles: false),
              ),
              bottomTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  getTitlesWidget: (value, meta) {
                    if (value == 0 || value == labels.length - 1) {
                      return const SizedBox(); 
                    }
                    return Text(labels[value.toInt()], style: const TextStyle(fontSize: 10));
                  },
                  interval: 1,
                  reservedSize: 20,
                ),
              ),
            ),
            borderData: FlBorderData(show: true, border: Border.all(color: Colors.black, width: 1)),
            maxY: maxY,
            lineBarsData: [
              LineChartBarData(
                spots: List.generate(data1.length, (i) => FlSpot(i.toDouble(), data1[i].toDouble())),
                isCurved: false,
                color: Colors.blue,
                barWidth: 3,
              ),
              LineChartBarData(
                spots: List.generate(data2.length, (i) => FlSpot(i.toDouble(), data2[i].toDouble())),
                isCurved: false,
                color: Colors.red,
                barWidth: 3,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBarChart(List<String> labels, List<double> data1) {
    double maxData = data1.isNotEmpty ? data1.reduce(max) : 0;
    double roughMaxY = ((maxData / 100).ceil() * 100).toDouble();
    double interval = getDynamicInterval(roughMaxY);
    double maxY = roughMaxY + interval;

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 20),
      color: Colors.white, 
      child: SizedBox(
        height: 300,
        child: BarChart(
          BarChartData(
            titlesData: FlTitlesData(
              leftTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  reservedSize: 40, 
                  interval: interval,
                  getTitlesWidget: (value, meta) => Text(
                    value.toInt().toString(),
                    style: const TextStyle(fontSize: 10.0),
                  )
                ),
              ),
              topTitles: const AxisTitles(
                sideTitles: SideTitles(showTitles: false),
              ), 
              rightTitles:const AxisTitles(
                sideTitles: SideTitles(showTitles: false),
              ),
              bottomTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  getTitlesWidget: (value, meta) {
                    if (value.toInt() >= 0 && value.toInt() < labels.length) {
                      String fullDate = labels[value.toInt()];
                      String shortDate = fullDate.substring(5); // ambil "MM-dd"
                      return Text(shortDate, style: const TextStyle(fontSize: 10));
                    }
                    return const SizedBox.shrink();
                  },
                  interval: 1,
                  reservedSize: 20,
                ),
              ),
            ),
            borderData: FlBorderData(show: true, border: Border.all(color: Colors.black, width: 1)),
            maxY: maxY,
            barGroups: List.generate(data1.length, (i) {
              return BarChartGroupData(
                x: i,
                barRods: [
                  BarChartRodData(toY: data1[i].toDouble(), color: Colors.green, width: 8),
                ],
              );
            }),
          ),
        ),
      ),
    );
  }

  Widget _buildLineChart(List<String> labels, List<double> data1) {
    double maxData = data1.isNotEmpty ? data1.reduce(max) : 0;
    double roughMaxY = ((maxData / 100).ceil() * 100).toDouble();
    double interval = getDynamicInterval(roughMaxY);
    double maxY = roughMaxY + interval;

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 20),
      color: Colors.white, 
      child: Container(
        padding: const EdgeInsets.only(right: 25, left:10, top: 10),
        height: 300,
        child: LineChart(
          LineChartData(
            minX: -0.5,
            maxX: labels.length - 0.5,
            minY: 0,
            titlesData: FlTitlesData(
              leftTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true, 
                  reservedSize: 40,
                  interval: interval,
                  getTitlesWidget: (value, meta) => Text(
                    value.toInt().toString(),
                    style: const TextStyle(fontSize: 10.0),
                  )
                ),
              ),
              topTitles: const AxisTitles(
                sideTitles: SideTitles(showTitles: false),
              ), 
              rightTitles:const AxisTitles(
                sideTitles: SideTitles(showTitles: false),
              ),
              bottomTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  getTitlesWidget: (value, meta) {
                    if (value == 0 || value == labels.length - 1) {
                      return const SizedBox(); 
                    }
                    return Text(labels[value.toInt()], style: const TextStyle(fontSize: 10));
                  },
                  interval: 1,
                  reservedSize: 20,
                ),
              ),
            ),
            borderData: FlBorderData(show: true, border: Border.all(color: Colors.black, width: 1)),
            maxY: maxY,
            lineBarsData: [
              LineChartBarData(
                spots: List.generate(data1.length, (i) => FlSpot(i.toDouble(), data1[i].toDouble())),
                isCurved: false,
                color: Colors.green,
                barWidth: 3,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPieChart(List<String> labels, List<double> data) {
    double total = data.fold(0, (sum, element) => sum + element); 

    return Container(
      color: Colors.white, 
      padding: const EdgeInsets.symmetric(vertical: 20),
      child: Column(
        children: [
          SizedBox(
            height: 300,
            child: PieChart(
              PieChartData(
                sections: List.generate(data.length, (i) {
                  double percentage = (data[i] / total) * 100;
                  return PieChartSectionData(
                    value: data[i],
                    title: "${data[i].toInt()} (${percentage.toStringAsFixed(1)}%)",
                    color: Colors.primaries[i % Colors.primaries.length],
                    radius: 150,
                    titleStyle: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.white),
                  );
                }),
                sectionsSpace: 2,
                centerSpaceRadius: 10, 
              ),
            ),
          ),

          const SizedBox(height: 20),

          Wrap(
            spacing: 12,
            runSpacing: 10,
            children: List.generate(labels.length, (i) {
              return Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 12,
                    height: 12,
                    color: Colors.primaries[i % Colors.primaries.length],
                  ),
                  const SizedBox(width: 6),
                  Text(
                    DateFormat('MM-dd').format(DateTime.parse(labels[i])),
                    style: const TextStyle(fontSize: 12),
                  ),
                ],
              );
            }),
          ),
        ],
      ),
    );
  }
}

double getDynamicInterval(double maxY) {
  final step = (maxY / 10).round();
  final base = (step / 100).ceil() * 100;
  return base.toDouble();
}