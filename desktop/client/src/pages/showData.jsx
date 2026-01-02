import axios from "axios";
import React, { lazy, Suspense, useContext, useEffect, useState } from "react";
import DatePicker from "react-datepicker";
import ExcelJS from "exceljs";
import "react-datepicker/dist/react-datepicker.css";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { saveAs } from "file-saver";

import { AppContent } from "@/context/appContext";
import { assets } from "@/assets/assets";
import Loading from "@/components/loading";

const VisitorChart = lazy(() => import("../components/visitorChart"));

const ShowData = () => {
  axios.defaults.withCredentials = true;

  const { backendUrl } = useContext(AppContent);
  const navigate = useNavigate();

  const [timePeriodSelection, setTimePeriodSelection] = useState("Daily");
  const [chartType, setChartType] = useState("Bar");
  const [visitorData, setVisitorData] = useState([]);
  const [visitorDataDaily, setVisitorDataDaily] = useState();

  const [selectedTimePeriod, setSelectedTimePeriod] = useState("Daily");
  const [selectedStartDate, setSelectedStartDate] = useState(null);
  const [selectedEndDate, setSelectedEndDate] = useState(null);
  const [selectedChartType, setSelectedChartType] = useState("Bar");
  const [isLoading, setIsLoading] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [cctvNameList, setCctvNameList] = useState();
  const [selectedCctv, setSelectedCctv] = useState();
  const [dataName, setDataName] = useState("");

  /**
   * @param {React.FormEvent<HTMLButtonElement>} e - Button event
   * @returns {Promise<void>}
   */
  const handleSearchButton = async (e) => {
    e.preventDefault();

    setTimePeriodSelection(selectedTimePeriod);
    setChartType(selectedChartType);

    let localStartDate;
    let localEndDate;
    let url;

    if (!selectedStartDate) {
      toast.error("Missing required fields");
      return;
    } else {
      localStartDate = new Date(
        selectedStartDate.getTime() -
          selectedStartDate.getTimezoneOffset() * 60000,
      )
        .toISOString()
        .split("T")[0];
    }

    if (!selectedEndDate && selectedTimePeriod === "Weekly") {
      toast.error("Missing required fields");
      return;
    } else if (selectedChartType && selectedTimePeriod === "Weekly") {
      localEndDate = new Date(
        selectedEndDate.getTime() - selectedEndDate.getTimezoneOffset() * 60000,
      )
        .toISOString()
        .split("T")[0];
    } else {
      localEndDate = null;
    }

    try {
      if (selectedTimePeriod === "Daily") {
        url = `${backendUrl}/api/visitor/daily/${localStartDate}`;
        setDataName(localStartDate);
      } else if (selectedTimePeriod === "Weekly") {
        if (!selectedEndDate) {
          toast.error("Please select an end date!");
          return;
        }
        url = `${backendUrl}/api/visitor/weekly/${localStartDate}/${localEndDate}`;
        setDataName(`${localStartDate}-${localEndDate}`);
      } else if (selectedTimePeriod === "Monthly") {
        const year = selectedStartDate.getFullYear();
        const month = (selectedStartDate.getMonth() + 1)
          .toString()
          .padStart(2, "0");
        url = `${backendUrl}/api/visitor/monthly/${year}/${month}`;
        setDataName(`${year}-${month}`);
      }
      setIsLoading(true);

      const { data } = await axios.get(url);

      if (data.success) {
        if (selectedTimePeriod === "Daily") {
          if (isChecked && selectedCctv) {
            setVisitorDataDaily(data.visitor.cctvData[selectedCctv]);
          } else {
            setVisitorDataDaily(data.visitor);
          }
        } else {
          setVisitorData(Array.isArray(data.visitors) ? data.visitors : []);
        }

        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error("No data found in the given date");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadData = async () => {
    if (!visitorDataDaily && timePeriodSelection === "Daily") {
      return toast.error("No data to export");
    }

    if (!visitorData && timePeriodSelection !== "Daily") {
      return toast.error("No data to export");
    }

    setIsLoading(true);

    const workbook = new ExcelJS.Workbook();
    const sheet1 = workbook.addWorksheet(
      `Visitors Data ${timePeriodSelection}`,
    );

    if (timePeriodSelection === "Daily" && visitorDataDaily) {
      sheet1.addRow(["Hours", "Visitor In", "Visitor Out"]);

      let visitorInTotal = new Array(24).fill(0);
      let visitorOutTotal = new Array(24).fill(0);

      if (isChecked && selectedCctv) {
        // @ts-ignore
        let selectedCctv = visitorDataDaily.cctvData[selectedCctv];
        if (selectedCctv) {
          selectedCctv.visitorIn.forEach((count, hour) => {
            visitorInTotal[hour] += count;
          });
          selectedCctv.visitorOut.forEach((count, hour) => {
            visitorOutTotal[hour] += count;
          });
          sheet1.addRow(["Total Visitor", selectedCctv.visitorTotal]);
        }
      } else {
        // @ts-ignore
        Object.values(visitorDataDaily.cctvData).forEach((cctv) => {
          cctv.visitorIn.forEach((count, hour) => {
            visitorInTotal[hour] += count;
          });
          cctv.visitorOut.forEach((count, hour) => {
            visitorOutTotal[hour] += count;
          });
        });
      }
      for (let hour = 0; hour < 24; hour++) {
        sheet1.addRow([
          `${hour.toString().padStart(2, "0")}:00 - ${(hour + 1).toString().padStart(2, "0")}:00`,
          visitorInTotal[hour],
          visitorOutTotal[hour],
        ]);
      }
      // @ts-ignore
      sheet1.addRow(["Total Visitor", visitorDataDaily.visitorToday]);
    } else if (
      (timePeriodSelection === "Weekly" || timePeriodSelection === "Monthly") &&
      visitorData.length > 0
    ) {
      sheet1.addRow(["Date", "Total Visitor"]);
      visitorData.forEach((item) => {
        sheet1.addRow([item.date, item.visitorToday || 0]);
      });

      const sheet2 = workbook.addWorksheet("CCTV");
      let rowPointer = 1;

      visitorData.forEach((item) => {
        const date = item.date;
        const cctvData = item.cctvData || {};

        Object.entries(cctvData).forEach(([cctvName, data]) => {
          sheet2.mergeCells(`A${rowPointer}:C${rowPointer}`);
          sheet2.getCell(`A${rowPointer}`).value = date;
          rowPointer++;

          sheet2.mergeCells(`A${rowPointer}:C${rowPointer}`);
          sheet2.getCell(`A${rowPointer}`).value = cctvName;
          rowPointer++;

          sheet2.getCell(`A${rowPointer}`).value = "Total Visitor";
          sheet2.mergeCells(`B${rowPointer}:C${rowPointer}`);
          sheet2.getCell(`B${rowPointer}`).value = data.visitorTotal || 0;
          rowPointer++;

          sheet2.addRow(["Hours", "Visitor In", "Visitor Out"]);
          rowPointer++;

          const visitorIn = data.visitorIn || Array(24).fill(0);
          const visitorOut = data.visitorOut || Array(24).fill(0);

          for (let hour = 0; hour < 24; hour++) {
            sheet2.addRow([
              `${hour.toString().padStart(2, "0")}:00 - ${(hour + 1).toString().padStart(2, "0")}:00`,
              visitorIn[hour],
              visitorOut[hour],
            ]);
            rowPointer++;
          }

          rowPointer++;
        });
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(blob, `visitor-data-${dataName}.xlsx`);

    toast.success("Data exported successfully");
    setIsLoading(false);
  };

  const handleDownloadGraph = () => {
    const chartCanvas = document.querySelector("canvas");
    if (!chartCanvas) {
      toast.error("Chart not found!");
      return;
    }

    const tempCanvas = document.createElement("canvas");
    const ctx = tempCanvas.getContext("2d");

    tempCanvas.width = chartCanvas.width;
    tempCanvas.height = chartCanvas.height;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

    ctx.drawImage(chartCanvas, 0, 0);

    const link = document.createElement("a");
    link.href = tempCanvas.toDataURL("image/png");
    link.download = `VisitorChart_${dataName}.png`;
    link.click();
  };

  useEffect(() => {
    const fetchCCTVData = async () => {
      try {
        const { data } = await axios.get(
          `${backendUrl}/api/flask/get_all_cctv_name`,
        );

        if (data.success) {
          setCctvNameList(data.data);
          setSelectedCctv(data.data[0]);
        } else {
          // @ts-ignore
          setCctvNameList();
        }
      } catch (error) {
        toast.error(error.message);
      }
    };

    fetchCCTVData();
  }, [backendUrl]);

  return (
    <div className="relative flex flex-col items-center w-full  min-h-screen p-6">
      <div
        className="absolute flex items-center gap-2 cursor-pointer top-4 left-4"
        onClick={() => navigate(-1)}
      >
        <img src={assets.arrowleft_icon} alt="Back" className="w-4 h-4" />
        <p className="text-sm font-medium text-gray-600 hover:underline">
          Back
        </p>
      </div>

      <div className="flex justify-center w-full mb-6">
        <h1 className="text-2xl font-bold">Show Visitor Data</h1>
      </div>

      <div className="flex flex-col w-full h-full p-4 bg-white">
        <div className="grid grid-cols-3 gap-4 w-full mb-4">
          <div className="flex flex-col">
            <label className="block mb-2 text-sm font-bold text-black">
              Time Period
            </label>
            <select
              value={selectedTimePeriod}
              onChange={(e) => setSelectedTimePeriod(e.target.value)}
              className="px-3 py-2 text-sm border-2 border-gray-300 rounded outline-none w-full focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            >
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>

          <div className="flex flex-col">
            <label className="block mb-2 text-sm font-bold text-black">
              {selectedTimePeriod === "Monthly"
                ? "Select Month"
                : "Select Date"}
            </label>
            <DatePicker
              selected={selectedStartDate}
              onChange={setSelectedStartDate}
              required
              dateFormat={
                selectedTimePeriod === "Monthly" ? "MMMM yyyy" : "yyyy-MM-dd"
              }
              showMonthYearPicker={selectedTimePeriod === "Monthly"}
              className="px-3 py-2 text-sm border-2 border-gray-300 rounded outline-none w-full focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
              onKeyDown={(e) => e.preventDefault()}
            />
          </div>

          {selectedTimePeriod === "Weekly" && (
            <div className="flex flex-col">
              <label className="block mb-2 text-sm font-bold text-black">
                End Date
              </label>
              <DatePicker
                selected={selectedEndDate}
                onChange={setSelectedEndDate}
                dateFormat="yyyy-MM-dd"
                className="px-3 py-2 text-sm border-2 border-gray-300 rounded outline-none w-full focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
                onKeyDown={(e) => e.preventDefault()}
              />
            </div>
          )}

          {isChecked && selectedTimePeriod === "Daily" && (
            <div className="flex flex-col">
              <label className="mb-2 font-sans text-sm font-bold">
                Select CCTV
              </label>
              <select
                value={selectedCctv}
                // @ts-ignore
                onChange={(e) => setSelectedCctv(e.target.value)}
                className="p-2 text-sm border-2 border-gray-300 rounded outline-none w-full focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
              >
                {
// @ts-ignore
                cctvNameList.length > 0 ? (
                  // @ts-ignore
                  cctvNameList.map((cctv, index) => (
                    <option key={index} value={cctv} className="py-2">
                      {cctv}
                    </option>
                  ))
                ) : (
                  <option disabled className="py-2">
                    No CCTV available
                  </option>
                )}
              </select>
            </div>
          )}
        </div>

        <div className="relative mb-3">
          {selectedTimePeriod === "Daily" && (
            <div className="absolute top-0 left-0  flex flex-row -mt-2">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => setIsChecked(!isChecked)}
              />
              <label className="ml-2 text-xs text-black">
                Show only on selected CCTV
              </label>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="flex flex-col">
            <label className="block mb-2 text-sm font-bold text-black">
              Chart Type
            </label>
            <select
              value={selectedChartType}
              onChange={(e) => setSelectedChartType(e.target.value)}
              className="px-3 py-2 text-sm border-2 border-gray-300 rounded outline-none w-full focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            >
              <option value="Bar">Bar</option>
              <option value="Line">Line</option>
              {selectedTimePeriod !== "Daily" && (
                <option value="Pie">Pie</option>
              )}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleSearchButton}
              className="w-full py-2 text-sm text-white bg-blue-500 rounded-sm hover:bg-blue-600"
            >
              Search
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-[80%_20%] gap-4">
          <div className="flex flex-col items-center">
            <div className="w-full mt-2">
              <Suspense fallback={<Loading />}>
                <VisitorChart
                  isChecked={isChecked}
                  visitorData={
                    timePeriodSelection === "Daily"
                      ? visitorDataDaily
                      : visitorData
                  }
                  chartType={chartType}
                  timePeriod={timePeriodSelection}
                />
              </Suspense>
            </div>
          </div>

          <div className="flex flex-col items-start">
            <h1 className="mb-2 text-base font-semibold">
              Export Data to Excel File
            </h1>
            <button
              onClick={handleDownloadData}
              className="px-4 py-2 w-full text-sm text-white bg-green-500 rounded-sm hover:bg-green-600"
            >
              Download Excel
            </button>

            <h1 className="mb-2 mt-4 text-base font-semibold">
              Export Graph to Image
            </h1>
            <button
              onClick={handleDownloadGraph}
              className="px-4 py-2 w-full text-sm text-white bg-green-500 rounded-sm hover:bg-green-600"
            >
              Download Graph
            </button>
          </div>
        </div>
      </div>

      {isLoading && <Loading />}
    </div>
  );
};

export default ShowData;
