import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;
import 'package:another_flushbar/flushbar.dart';
import 'package:dropdown_button2/dropdown_button2.dart';
import 'package:excel/excel.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:gallery_saver_plus/gallery_saver.dart';
import 'package:jwt_decoder/jwt_decoder.dart';
import 'package:loading_animation_widget/loading_animation_widget.dart';
import 'package:month_picker_dialog/month_picker_dialog.dart';
import 'package:path_provider/path_provider.dart';
import 'package:people_counter_application/NavBar.dart';
import 'package:people_counter_application/components/colors.dart';
import 'package:people_counter_application/components/digital_clock.dart';
import 'package:people_counter_application/components/visitor_chart.dart';
import 'package:people_counter_application/helpers/file_notification_helper.dart';
import 'package:people_counter_application/providers/visitor_provider.dart';
import 'package:people_counter_application/services/auth_service.dart';
import 'package:people_counter_application/services/visitor_service.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:shared_preferences/shared_preferences.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  final _authService = AuthService();
  final _visitorService = VisitorService();

  late String email = 'Unknown Email';
  late String location = 'Unknown Location';
  late String username = 'Unknown Username';
  bool _isLoading = true;
  GlobalKey repaintKey = GlobalKey(); 

  String? selectedTimePeriod = "Daily"; 
  DateTime? selectedStartDate;
  DateTime? selectedEndDate;
  String? selectedChartType;
  String? selectedCCTVName;
  bool isChecked = false;
  List<String> cctvNameList = [];
  String? selectedCCTV;
  Map<String, dynamic> _visitorDataDaily = {};
  List<dynamic> _visitorDataWeeklyOrMonthly = [];

  TextEditingController startDateController = TextEditingController();
  TextEditingController endDateController = TextEditingController();
  late ScrollController _scrollController;

  @override
  void initState() {
    super.initState();
    _loadData();
    _scrollController = ScrollController();
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final prefs = await SharedPreferences.getInstance();
      String? cookies = prefs.getString('token');
      if (cookies != null) {
        Map<String, dynamic> decodedToken = JwtDecoder.decode(cookies);
        setState(() {
          email = decodedToken['email'] ?? 'Unknown Email';
          location = decodedToken['location'] ?? 'Unknown LocHation';
          username = decodedToken['username'] ?? 'Unknown Username';
          _isLoading = false;
        });
      }
    });
  }

  Future<void> _selectStartDate(BuildContext context, TextEditingController controller) async {
    final date = await showDatePicker(
      builder: (context, child)  {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Colors.blue, 
              onPrimary: Colors.black, 
              onSurface: Colors.black,
            ),
          ),
          child: child!,
        );
      },
      context: context,
      initialDate: selectedStartDate ?? DateTime.now(),
      currentDate:  DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now().add(const Duration(days: 3650)),
    );

    if (date != null) {
      setState(() {
        controller.text = "${date.toLocal()}".split(' ')[0]; 
        selectedStartDate = date;
      });
    }
  }

  Future<void> _selectEndDate(BuildContext context, TextEditingController controller) async {
     final date = await showDatePicker(
      builder: (context, child)  {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Colors.blue, 
              onPrimary: Colors.black, 
              onSurface: Colors.black,
            ),
          ),
          child: child!,
        );
      },
      context: context,
      initialDate: selectedEndDate ?? DateTime.now(),
      currentDate:  DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now().add(const Duration(days: 3650)),
    );

    if (date != null) {
      setState(() {
        controller.text = "${date.toLocal()}".split(' ')[0]; 
        selectedEndDate = date;
      });
    }
  }

  Future<void> _selectMonthYear(BuildContext context, TextEditingController controller) async{
    final date = await showMonthPicker(
      context: context,
      initialDate: selectedStartDate ?? DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 3650)),
      lastDate: DateTime.now().add(const Duration(days: 3650)),
      monthPickerDialogSettings: MonthPickerDialogSettings(
        headerSettings: const PickerHeaderSettings(
          headerCurrentPageTextStyle: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white),
          headerBackgroundColor: Colors.blue,
          headerSelectedIntervalTextStyle: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white),
        ),
        dialogSettings: const PickerDialogSettings(
          locale: Locale('en'),
          dialogRoundedCornersRadius: 20,
          dialogBackgroundColor: Colors.white,
        ),
        dateButtonsSettings: PickerDateButtonsSettings(
          buttonBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(40)),
          selectedMonthBackgroundColor: Colors.blue,
          selectedMonthTextColor: Colors.white,
          unselectedMonthsTextColor: Colors.black,
          currentMonthTextColor: Colors.green,
          yearTextStyle: const TextStyle(
              fontSize: 14,
          ),
          monthTextStyle: const TextStyle(
              fontSize: 14,
          ),
        ),
        actionBarSettings: const PickerActionBarSettings(
          cancelWidget: Text('Cancel', style: TextStyle(color: Colors.red)),
          confirmWidget: Text('Confirm', style: TextStyle(color: Colors.blue)),
          buttonSpacing: 10,
        )
      )
    );

    if (date != null) {
      setState(() {
        controller.text = "${date.year}-${date.month.toString().padLeft(2, '0')}"; 
        selectedStartDate = date;
      });
    }
  }

  Future<void> _searchData() async {
    setState(() {
      _visitorDataDaily = {};
      _visitorDataWeeklyOrMonthly = [];
    });

    if (selectedStartDate == null || selectedTimePeriod == null || selectedChartType == null) {
      return _notification({"success": false, "message": "Missing required fields"}).show(context);
    } 

    if (selectedEndDate == null && selectedTimePeriod == "Weekly") {
      return _notification({"success": false, "message": "Missing required fields"}).show(context);
    } 

    if (selectedTimePeriod == 'Daily' && selectedStartDate != null) {
      setState(() => _isLoading = true);
      final response = await _visitorService.getVisitorDataDaily("${selectedStartDate!.year}-${selectedStartDate!.month.toString().padLeft(2, '0')}-${selectedStartDate!.day.toString().padLeft(2, '0')}");

      if(!mounted) return;
      _notification(response).show(context);

      if(response['success']) {
        setState(() => _visitorDataDaily = response['visitor'] ?? {});
        setState(() => _visitorDataWeeklyOrMonthly = []);
      } 

      setState(() =>_isLoading = false);
    } else if (selectedTimePeriod == 'Weekly' && selectedStartDate != null && selectedEndDate != null) {
      setState(() => _isLoading = true);
      String startDate = "${selectedStartDate!.year}-${selectedStartDate!.month.toString().padLeft(2, '0')}-${selectedStartDate!.day.toString().padLeft(2, '0')}";
      String endDate = "${selectedEndDate!.year}-${selectedEndDate!.month.toString().padLeft(2, '0')}-${selectedEndDate!.day.toString().padLeft(2, '0')}";
      final response = await _visitorService.getVisitorDataWeekly(startDate, endDate);
      
      if(!mounted) return;
      _notification(response).show(context);

      if(response['success']) {
        setState(() => _visitorDataWeeklyOrMonthly = response['visitor']  ?? []);
        setState(() => _visitorDataDaily = {});
      }

      setState(() =>_isLoading = false);
    } else if (selectedTimePeriod == 'Monthly' && selectedStartDate != null) {
      setState(() => _isLoading = true);
      String year = selectedStartDate!.year.toString();
      String month = selectedStartDate!.month.toString().padLeft(2, '0');
      final response = await _visitorService.getVisitorDataMonthly(year, month);
      
      if(!mounted) return;
      _notification(response).show(context);

      if(response['success']) {
        setState(() => _visitorDataWeeklyOrMonthly = response['visitor'] ?? []);
        setState(() => _visitorDataDaily = {});
      }

      setState(() =>_isLoading = false);
    } 
  }

  Future<void> _downloadDataToExcel() async {
    if(_visitorDataDaily.isEmpty && selectedTimePeriod == "Daily") {
      return _notification({"success": false, "message": "Missing required fields"}).show(context);
    } 

    if (_visitorDataWeeklyOrMonthly.isEmpty && (selectedTimePeriod == "Weekly" || selectedTimePeriod == "Monthly")) {
      return _notification({"success": false, "message": "Missing required fields"}).show(context);
    }

    setState(() => _isLoading = true);

    var excel = Excel.createExcel();
    Sheet sheet = excel['Visitors Data $selectedTimePeriod'];
    excel.delete('Sheet1'); 

    // Daily Data
    if (selectedTimePeriod == "Daily") {
      List<String> headers = ['Hours', 'Visitor In', 'Visitor Out'];
      for (int i = 0; i < headers.length; i++) {
        sheet.cell(CellIndex.indexByColumnRow(columnIndex: i, rowIndex: 0)).value = TextCellValue(headers[i]);
      }

      Map<String, dynamic> cctvData = _visitorDataDaily['cctvData'] ?? {};
      List<int> totalVisitorIn = List.filled(24, 0);
      List<int> totalVisitorOut = List.filled(24, 0);
      
      cctvData.forEach((cctvName, data) {
        List<int> visitorIn = List<int>.from(data['visitorIn'] ?? List.filled(24, 0));
        List<int> visitorOut = List<int>.from(data['visitorOut'] ?? List.filled(24, 0));

        for (int i = 0; i < 24; i++) {
          totalVisitorIn[i] += visitorIn[i];
          totalVisitorOut[i] += visitorOut[i];
        }
      });

      for (int i = 0; i < 24; i++) {
        sheet.cell(CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: i + 1))
          .value = TextCellValue("${i.toString().padLeft(2, '0')}:00 - ${(i + 1).toString().padLeft(2, '0')}:00");
        sheet.cell(CellIndex.indexByColumnRow(columnIndex: 1, rowIndex: i + 1))
          .value = IntCellValue(totalVisitorIn[i]);
        sheet.cell(CellIndex.indexByColumnRow(columnIndex: 2, rowIndex: i + 1))
          .value = IntCellValue(totalVisitorOut[i]);
      }

      sheet.merge(
        CellIndex.indexByColumnRow(columnIndex: 1, rowIndex: 25),
        CellIndex.indexByColumnRow(columnIndex: 2, rowIndex: 25),
      );
      sheet.cell(CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: 25)).value = TextCellValue("Total Visitor");
      sheet.cell(CellIndex.indexByColumnRow(columnIndex: 1, rowIndex: 25)).value = IntCellValue(_visitorDataDaily['visitorToday'] ?? 0);
    } 

    // Weekly or Monthly Data
    else if (selectedTimePeriod == "Weekly" || selectedTimePeriod == "Monthly") {
      List<String> headers = ['Date', 'Visitor Total'];
      for (int i = 0; i < headers.length; i++) {
        sheet.cell(CellIndex.indexByColumnRow(columnIndex: i, rowIndex: 0)).value = TextCellValue(headers[i]);
      }

      for (int i = 0; i < _visitorDataWeeklyOrMonthly.length; i++) {
        sheet.cell(CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: i + 1))
          .value = TextCellValue(_visitorDataWeeklyOrMonthly[i]['date'].toString());
        sheet.cell(CellIndex.indexByColumnRow(columnIndex: 1, rowIndex: i + 1))
          .value = IntCellValue(_visitorDataWeeklyOrMonthly[i]['visitorToday']);
      }

      Sheet cctvSheet = excel['CCTV'];
      int currentRow = 0;

      for (int i = 0; i < _visitorDataWeeklyOrMonthly.length; i++) {
        Map<String, dynamic> cctvData = _visitorDataWeeklyOrMonthly[i]['cctvData'] ?? {};

        cctvData.forEach((cctvName, data) {
          cctvSheet.merge(
            CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: currentRow),
            CellIndex.indexByColumnRow(columnIndex: 2, rowIndex: currentRow),
          );
          cctvSheet.cell(CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: currentRow)).value = TextCellValue(_visitorDataWeeklyOrMonthly[i]['date'].toString());
          currentRow++; 

          cctvSheet.merge(
            CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: currentRow),
            CellIndex.indexByColumnRow(columnIndex: 2, rowIndex: currentRow),
          );
          cctvSheet.cell(CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: currentRow)).value = TextCellValue(cctvName);
          currentRow++; 

          cctvSheet.merge(
            CellIndex.indexByColumnRow(columnIndex: 1, rowIndex: currentRow),
            CellIndex.indexByColumnRow(columnIndex: 2, rowIndex: currentRow),
          );
          cctvSheet.cell(CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: currentRow)).value = TextCellValue("Total Visitor");
          cctvSheet.cell(CellIndex.indexByColumnRow(columnIndex: 1, rowIndex: currentRow)).value = IntCellValue(data['visitorTotal']);
          currentRow++; 

          List<String> headers = ['Hours', 'Visitor In', 'Visitor Out'];
          for (int j = 0; j < headers.length; j++) {
            cctvSheet.cell(CellIndex.indexByColumnRow(columnIndex: j, rowIndex: currentRow)).value = TextCellValue(headers[j]);
          }
          currentRow++; 

          List<int> visitorIn = List<int>.from(data['visitorIn'] ?? List.filled(24, 0));
          List<int> visitorOut = List<int>.from(data['visitorOut'] ?? List.filled(24, 0));

         for (int hour = 0; hour < 24; hour++) {
          cctvSheet.cell(CellIndex.indexByColumnRow(columnIndex: 0, rowIndex: currentRow))
            .value = TextCellValue("${hour.toString().padLeft(2, '0')}:00 - ${(hour + 1).toString().padLeft(2, '0')}:00");
          cctvSheet.cell(CellIndex.indexByColumnRow(columnIndex: 1, rowIndex: currentRow))
            .value = IntCellValue(visitorIn[hour]);
          cctvSheet.cell(CellIndex.indexByColumnRow(columnIndex: 2, rowIndex: currentRow))
            .value = IntCellValue(visitorOut[hour]);
          currentRow++;
        }

          currentRow++; 
        });
      }
    }

   if (await requestPermission()) {
      String filePath = '/storage/emulated/0/Download/${_getFileName()}.xlsx';

      List<int>? fileBytes = excel.save();
      try {
        if (fileBytes != null) {
          File(filePath)
            ..createSync(recursive: true)
            ..writeAsBytesSync(fileBytes);
        }

        if(mounted){
          await FileNotificationHelper.showFileNotification(
            title: "Export Success",
            body: "Tap to open Excel file",
            filePath: filePath,
          );
        }
      } catch (e) {
        if(mounted){
          _notification({"success": false, "message": "Failed to export file"}).show(context);
        }
      }
    } else {
      if(mounted){
        _notification({"success": false, "message": "Permission denied"}).show(context);
      }
    }

    setState(() => _isLoading = false);
  }

  Future<bool> requestPermission() async {
    var status = await Permission.storage.request();
    return status.isGranted;
  }

  Future<void> _downloadDataToImage() async {
    try {
      RenderRepaintBoundary boundary = repaintKey.currentContext!.findRenderObject() as RenderRepaintBoundary;
      await Future.delayed(const Duration(seconds: 1));
      ui.Image image = await boundary.toImage(pixelRatio: 3.0);
      ByteData? byteData = await image.toByteData(format: ui.ImageByteFormat.png);
      Uint8List pngBytes = byteData!.buffer.asUint8List();

      var status = await Permission.storage.request();
      if (!status.isGranted) return;

      final directory = await getExternalStorageDirectory();
      final String filePath = '${directory!.path}/${_getFileName()}.png';

      File file = File(filePath);
      await file.writeAsBytes(pngBytes);

      bool? result = await GallerySaver.saveImage(filePath, albumName: "Visitor Counter");

      if (result == true) {
        await FileNotificationHelper.showFileNotification(
          title: "Export Success",
          body: "Tap to open chart image",
          filePath: filePath,
        );
      }
    } catch (e) {
      if(mounted){
        _notification({"success": false, "message": "Failed to save"}).show(context);
      }
    } 
  }

  String _getFileName() {
    String fileName = '';

    if (selectedTimePeriod == "Daily") {
      String date = "${selectedStartDate!.year}-${selectedStartDate!.month.toString().padLeft(2, '0')}-${selectedStartDate!.day.toString().padLeft(2, '0')}";
      fileName = 'visitor-data-$date';
    } else if (selectedTimePeriod == "Weekly") {
      String startDate = "${selectedStartDate!.year}-${selectedStartDate!.month.toString().padLeft(2, '0')}-${selectedStartDate!.day.toString().padLeft(2, '0')}";
      String endDate = "${selectedEndDate!.year}-${selectedEndDate!.month.toString().padLeft(2, '0')}-${selectedEndDate!.day.toString().padLeft(2, '0')}";
      fileName = 'visitor-data-$startDate-$endDate';
    } else if (selectedTimePeriod == "Monthly") {
      String month = "${selectedStartDate!.year}-${selectedStartDate!.month.toString().padLeft(2, '0')}";
      fileName = 'visitor-data-$month';
    }

    return fileName;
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

  Future<void> _logout() async { 
    setState(() => _isLoading = true);
    try {
      final response = await _authService.logout();
      if(!mounted) return;
      
      if (response['success']) {
        SchedulerBinding.instance.addPostFrameCallback((_) {
          _notification(response).show(context);
        });
        Navigator.pushReplacementNamed(context, '/login');
      } else {
        _notification(response).show(context);
      }
    } catch (e) {
      if(mounted){
         _notification({"success": false, "message": "Failed to logout"}).show(context);
      }
    } finally{
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final visitorState = ref.watch(visitorProvider);

    return Scaffold(
      drawer: NavBar(
        username: username, 
        email: email, 
        location: location, 
        onLogout: _logout
      ),
      appBar: AppBar(
        iconTheme: const IconThemeData(
          color: Colors.white, 
        ),
        backgroundColor: AppColors.primary,
        title: const Text(
          'Visitor Counter', 
          style: TextStyle(
            color: Colors.white,
            fontFamily: "Poppins", 
            fontSize: 18,
            fontWeight: FontWeight.bold
          )
        )
      ),
      body: Stack(
        children: [
          SingleChildScrollView(
            controller: _scrollController,
            physics: const ClampingScrollPhysics(),
            scrollDirection: Axis.vertical,
            child: Center(
              child: Column(
                children: [
                  Container(
                    height: MediaQuery.of(context).size.height * 0.12,
                    padding: const EdgeInsets.only(left: 20, right: 20, bottom: 20, top: 24),
                    decoration: const BoxDecoration(
                      color: AppColors.primary,
                      borderRadius: BorderRadius.only(
                        bottomLeft: Radius.circular(36),
                        bottomRight: Radius.circular(36)
                      )
                    ), 
                    child: Column(
                      children: [
                        Row(
                          children: <Widget>[
                            Text(
                              'Welcome, $username', 
                              style: const TextStyle(
                                fontSize: 18, 
                                fontWeight: FontWeight.bold,
                                color: Colors.white
                              ),
                            ),
                            const Spacer(),
                            SvgPicture.asset("assets/icons/logo_white.svg", width: 100.0, height: 50.0)
                          ],
                        ),
                      ],
                    ),
                  ),

                  Container(
                    color: Colors.white,
                    child: Padding(
                      padding: const EdgeInsets.only(top: 12.0, left: 12.0, right: 12.0),
                      child: Column(
                        children: [
                          Row(
                            children: <Widget> [
                              SizedBox(
                                width: MediaQuery.of(context).size.width * 0.6 - 10,
                                child: Row(
                                  children: <Widget>[
                                    const Icon(
                                      Icons.location_pin, 
                                      color: Colors.blueAccent
                                    ),
                                    const SizedBox(width: 8.0),
                                    Flexible(
                                      child: Text(
                                        location,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.bold
                                        ),
                                        softWrap: true,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                          
                              const Spacer(),
                          
                              const DigitalClock() 
                            ],
                          ),
                      
                          const SizedBox(height: 10),
                          
                          visitorState.when(
                            data: (visitorData) {
                              cctvNameList = visitorData.cctvData.keys.toList();
                              return _buildVisitorUI(visitorData);
                            },
                            loading: () => const Center(child: CircularProgressIndicator(color: Colors.blue, padding: EdgeInsets.symmetric(vertical: 20))), 
                            error: (error, _) => Center(child: Text("Error: $error")),
                          ),
                          
                          const SizedBox(height: 20),
                          const Text("Show Data as Graphic", style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 20),
                          _buildShowData() 
                        ],
                      ),
                    ),
                  ),      
                ],
              ),
            ),
          ),

          if (_isLoading)
            Positioned.fill(
              child: Container(
                color: Colors.black.withValues(alpha: 0.5),
                child: Center(
                  child: LoadingAnimationWidget.threeArchedCircle(
                    color: Colors.blueAccent,
                    size: 100,
                  ),
                ),
              ),
            ), 
        ],
      ) 
    );
  }

  Widget _buildVisitorUI(VisitorData visitorData) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header
          Card(
            elevation: 4,
            color: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.person, color: Colors.blue),
                      SizedBox(width: 10),
                      Text(
                        "Total Visitor Today",
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  Text(
                    '${visitorData.visitorToday}',
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.blue),
                  ),
                ],
              ),
            ),
          ),

          // Info and Timer
          const SizedBox(height: 20),
          const Text('Visitor Data from CCTV', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
          const SizedBox(height: 5),

          // CCTV Data Table
          LayoutBuilder(
            builder: (context, constraints) {
              return Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(8),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.grey.withValues(alpha: 0.5),
                      spreadRadius: 2,
                      blurRadius: 5,
                      offset: const Offset(0, 3),
                    ),
                  ],
                ),
                child: Table(
                  border: TableBorder.all(color: Colors.grey[300]!, width: 1),
                  columnWidths: const {
                    0: FlexColumnWidth(2),
                    1: FlexColumnWidth(1),
                  },
                  children: [
                    // Header Row
                    TableRow(
                      decoration: BoxDecoration(color: Colors.grey[200]),
                      children: const [
                        Padding(
                          padding: EdgeInsets.all(12.0),
                          child: Center(child: Text("CCTV Name", style: TextStyle(fontWeight: FontWeight.bold))),
                        ),
                        Padding(
                          padding: EdgeInsets.all(12.0),
                          child: Center(child: Text("Visitor Count", style: TextStyle(fontWeight: FontWeight.bold))),
                        ),
                      ],
                    ),

                    // Data Row
                    if (visitorData.cctvData.isEmpty)
                      const TableRow(
                        children: [
                          Padding(
                            padding: EdgeInsets.all(12.0),
                            child: Center(child: Text("No Visitors Today", style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold))),
                          ),
                          Padding(
                            padding: EdgeInsets.all(12.0),
                            child: Center(child: Text("-")),
                          ),
                        ],
                      )
                    else
                      ...visitorData.cctvData.entries.map((entry) {
                        return TableRow(
                          children: [
                            Padding(
                              padding: const EdgeInsets.all(12.0),
                              child: Center(child: Text(entry.key, style: const TextStyle(fontSize: 14))),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(12.0),
                              child: Center(child: Text("${entry.value.visitorTotal}", style: const TextStyle(fontSize: 14))),
                            ),
                          ],
                        );
                      }
                    ),
                  ],
                ),
              );
            }
          ),
        ],
      ),
    );
  }

  Widget _buildShowData() {
    final List<String> listDataType = ["Daily", "Weekly", "Monthly"];
    final List<String> listChartTypeDaily = ["Bar", "Line"];
    final List<String> listChartTypeNonDaily = ["Bar", "Line", "Pie"];

    return Align(
      alignment: Alignment.centerLeft,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Data Type
          const Text("Select Time Period", style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
          Row(
            children: [
              SizedBox(
                width: MediaQuery.of(context).size.width * 0.5 - 16,
                child: DropdownButtonFormField2<String>(
                  value: selectedTimePeriod,
                  isExpanded: true,
                  decoration: InputDecoration(
                    contentPadding: const EdgeInsets.symmetric(vertical: 8),
                    focusedBorder: OutlineInputBorder(
                      borderSide: const BorderSide(color: Colors.blue, width: 2.0),
                      borderRadius: BorderRadius.circular(8.0),
                    ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(4.0),
                    ),
                  ),
                  hint: const Text(
                    'Select Data Type',
                    style: TextStyle(fontSize: 14),
                  ),
                  items: listDataType
                    .map((item) => DropdownMenuItem<String>(
                          value: item,
                          child: Text(
                            item,
                            style: const TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.normal
                            ),
                          ),
                        ))
                    .toList(),
                  validator: (value) {
                    if (value == null) {
                      return 'Please select data type.';
                    }
                    return null;
                  },
                  onChanged: (value) {
                    setState(() {
                      startDateController.text = "";
                      endDateController.text = "";
                      _visitorDataDaily = {};
                      _visitorDataWeeklyOrMonthly = [];
                      selectedStartDate = null;
                      selectedEndDate = null;
                      selectedTimePeriod = value;
                    });
                  },
                  buttonStyleData: const ButtonStyleData(
                    padding: EdgeInsets.only(right: 8),
                  ),
                  iconStyleData: const IconStyleData(
                    icon: Icon(
                      Icons.arrow_drop_down,
                      color: Colors.black45,
                    ),
                    iconSize: 24,
                  ),
                  dropdownStyleData: DropdownStyleData(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(15),
                      color: Colors.white,
                    ),
                  ),
                  menuItemStyleData: const MenuItemStyleData(
                    padding: EdgeInsets.symmetric(horizontal: 16),
                  ),
                ),
              ),

              if (selectedTimePeriod == 'Daily')
              Expanded( 
                child: Row(
                  children: [
                    Checkbox(
                      value: isChecked,
                      activeColor: Colors.blue,
                      onChanged: (bool? value) {
                        setState(() {
                          isChecked = value!;
                        });
                      },
                    ),
                    const Flexible( 
                      child: Text(
                        'Show only on selected CCTV',
                        style: TextStyle(fontSize: 12),
                        overflow: TextOverflow.visible, 
                        softWrap: true,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          
          const SizedBox(height: 10),

          Row(
            children: [
              // Start Date
              SizedBox(
                width: MediaQuery.of(context).size.width * 0.5 - 16,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (selectedTimePeriod == 'Weekly')
                      const Text(
                        'Select Start Date',
                        style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                      )
                    else
                      Text(
                        selectedTimePeriod == 'Monthly' ? 'Select Month' : 'Select Date',
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                      ),
                    
                    TextField(
                      controller: startDateController,
                      onTap: () {
                        if (selectedTimePeriod == 'Monthly') {
                          _selectMonthYear(context, startDateController);
                        } else {
                          _selectStartDate(context, startDateController);
                        }
                      },
                      decoration:  InputDecoration(
                        border: const OutlineInputBorder(),
                        suffixIcon: const Icon(Icons.calendar_today),
                        focusedBorder: OutlineInputBorder(
                          borderSide: const BorderSide(color: Colors.blue, width: 2.0),
                          borderRadius: BorderRadius.circular(2.0),
                        )
                      ),
                      readOnly: true,
                    ),
                  ],
                ),
              ),
              
              const SizedBox(width: 16),

              // End Date
              if (selectedTimePeriod == 'Weekly')
                Expanded(
                  flex: 1,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Select End Date',
                        style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                      ),
                      TextField(
                        controller: endDateController,
                        onTap: () => _selectEndDate(context, endDateController),
                        decoration:  InputDecoration(
                          border: const OutlineInputBorder(),
                          suffixIcon: const Icon(Icons.calendar_today),
                          focusedBorder: OutlineInputBorder(
                            borderSide: const BorderSide(color: Colors.blue, width: 2.0),
                            borderRadius: BorderRadius.circular(2.0),
                          )
                        ),
                        readOnly: true,
                      ),
                    ],
                  ),
                ),
              ],
            ),

          const SizedBox(height: 10),
          
          Row(
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Chart Type', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                  SizedBox(
                    width: MediaQuery.of(context).size.width * 0.5 - 16,
                    child: DropdownButtonFormField2<String>(
                      value: selectedChartType,
                      isExpanded: true,
                      decoration: InputDecoration(
                        contentPadding: const EdgeInsets.symmetric(vertical: 8),
                        focusedBorder: OutlineInputBorder(
                          borderSide: const BorderSide(color: Colors.blue, width: 2.0),
                          borderRadius: BorderRadius.circular(8.0),
                        ),
                        fillColor: Colors.white,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(4.0),
                        ),
                      ),
                      hint: const Text(
                        'Select Data Type',
                        style: TextStyle(fontSize: 14),
                      ),
                      items: (selectedTimePeriod == 'Daily' ? listChartTypeDaily : listChartTypeNonDaily)
                        .map((item) => DropdownMenuItem<String>(
                              value: item,
                              child: Text(
                                item,
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.normal
                                ),
                              ),
                            ))
                        .toList(),
                      validator: (value) {
                        if (value == null) {
                          return 'Please select data type.';
                        }
                        return null;
                      },
                      onChanged: (value) {
                          setState(() {
                          selectedChartType = value;
                        });
                      },
                      buttonStyleData: const ButtonStyleData(
                        padding: EdgeInsets.only(right: 8),
                      ),
                      iconStyleData: const IconStyleData(
                        icon: Icon(
                          Icons.arrow_drop_down,
                          color: Colors.black45,
                        ),
                        iconSize: 24,
                      ),
                      dropdownStyleData: DropdownStyleData(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(15),
                          color: Colors.white,
                        ),
                      ),
                      menuItemStyleData: const MenuItemStyleData(
                        padding: EdgeInsets.symmetric(horizontal: 16),
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(width: 16),

              if (selectedTimePeriod == 'Daily' && isChecked)
                Expanded(
                  flex: 1,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('CCTV Name', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                      SizedBox(
                        width: MediaQuery.of(context).size.width * 0.5 - 16,
                        child: DropdownButtonFormField2<String>(
                          value: selectedCCTVName,
                          isExpanded: true,
                          decoration: InputDecoration(
                            contentPadding: const EdgeInsets.symmetric(vertical: 8),
                            focusedBorder: OutlineInputBorder(
                              borderSide: const BorderSide(color: Colors.blue, width: 2.0),
                              borderRadius: BorderRadius.circular(8.0),
                            ),
                            fillColor: Colors.white,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(4.0),
                            ),
                          ),
                          hint: Text(
                            cctvNameList.isNotEmpty ? cctvNameList[0] : 'No CCTV Available',
                            overflow: TextOverflow.ellipsis, 
                            maxLines: 1,
                            style: const TextStyle(fontSize: 14),
                          ),
                          items: (cctvNameList)
                            .map((item) => DropdownMenuItem<String>(
                                  value: item,
                                  child: Text(
                                    item,
                                    style: const TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.normal
                                    ),
                                  ),
                                ))
                            .toList(),
                          validator: (value) {
                            if (value == null) {
                              return 'Please select data type.';
                            }
                            return null;
                          },
                          onChanged: (value) {
                              setState(() {
                              selectedCCTVName = value;
                            });
                          },
                          buttonStyleData: const ButtonStyleData(
                            padding: EdgeInsets.only(right: 8),
                          ),
                          iconStyleData: const IconStyleData(
                            icon: Icon(
                              Icons.arrow_drop_down,
                              color: Colors.black45,
                            ),
                            iconSize: 24,
                          ),
                          dropdownStyleData: DropdownStyleData(
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(15),
                              color: Colors.white,
                            ),
                          ),
                          menuItemStyleData: const MenuItemStyleData(
                            padding: EdgeInsets.symmetric(horizontal: 16),
                          ),
                        ),
                      ),
                    ]
                  )
                )
            ]
          ),
          
          const SizedBox(height: 10),

          // Show Data Button
          SizedBox(
            width: double.infinity, 
            child: ElevatedButton(
              onPressed: _isLoading ? null : _searchData,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 4.0),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(6.0)
                )
              ),
              child: const Text('Search', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            ),
          ),

          const SizedBox(height: 10),

          if (!_isLoading && (_visitorDataDaily.isNotEmpty || _visitorDataWeeklyOrMonthly.isNotEmpty))
            LayoutBuilder(builder: (context, constraints) {
              int dataCount = 0;

              if (selectedTimePeriod == "Daily" && _visitorDataDaily.containsKey("cctvData")) {
                dataCount = 24; 
              } else if ((selectedTimePeriod == "Weekly" || selectedTimePeriod == "Monthly") && _visitorDataWeeklyOrMonthly.isNotEmpty) {
                dataCount = _visitorDataWeeklyOrMonthly.length + 5;
              }

              double minWidthPerData = 40.0;
              double chartWidth = 0;
              if (selectedChartType == "Pie"){
                chartWidth = constraints.maxWidth;
              } else {
                chartWidth = dataCount * minWidthPerData;
              }
              
              return SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: ConstrainedBox(
                    constraints: BoxConstraints(
                      minWidth: constraints.maxWidth,
                      maxWidth: chartWidth > constraints.maxWidth ? chartWidth : constraints.maxWidth,
                    ),
                    child: RepaintBoundary(
                      key: repaintKey,
                      child: Container(
                        color: Colors.white,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            VisitorChart(
                              isChecked: isChecked,
                              visitorData: _visitorDataDaily,
                              visitorDataWeeklyOrMonthly: _visitorDataWeeklyOrMonthly,
                              chartType: selectedChartType ?? 'Line',
                              timePeriod: selectedTimePeriod ?? 'Daily',
                            ),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                if (selectedTimePeriod == "Daily" && _visitorDataDaily.containsKey("cctvData")) ...[
                                  _buildLegendItem(Colors.blue, "Visitor In"),
                                  const SizedBox(width: 10),
                                  _buildLegendItem(Colors.red, "Visitor Out"),
                                ] else if ((selectedTimePeriod == "Weekly" || selectedTimePeriod == "Monthly") && selectedChartType != "Pie") ...[
                                  _buildLegendItem(Colors.green, "Total Visitor"),
                                ],
                              ],
                            ),
                            const SizedBox(height: 20),
                          ],
                        ),
                      ) 
                    ),
                  ),
                );
            }
          ),

          // Download Data Button
          Row(
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Align(
                    alignment: Alignment.centerLeft,
                    child: Text('Export Data to Excel File', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                  ),    
                  SizedBox(
                    width: MediaQuery.of(context).size.width * 0.5 - 10, 
                    child: ElevatedButton(
                      onPressed: _isLoading ? null : _downloadDataToExcel,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.blue,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 4.0),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(6.0)
                        )
                      ),
                      child: const Text('Download', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Align(
                      alignment: Alignment.centerLeft,
                      child: Text('Export Graph to Image', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    ),    
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: _isLoading ? null : _downloadDataToImage,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.blue,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 4.0),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(6.0)
                          )
                        ),
                        child: const Text('Download', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                      ),
                    ),
                  ],
                ),
              )
          ])
        ],
      )
    );
  }

  Widget _buildLegendItem(Color color, String label) {
    return Row(
      children: [
        Container(
          width: 12,
          height: 12,
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(4),
          ),
        ),
        const SizedBox(width: 5),
        Text(label, style: const TextStyle(fontSize: 12)),
      ],
    );
  }
}
