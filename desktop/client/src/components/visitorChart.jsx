import React from "react";
import PropTypes from "prop-types";
import { Bar, Line, Pie } from "react-chartjs-2";
import {
  Chart,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

Chart.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
);

/**
 * @typedef {object} VisitorDataDaily
 * @property {number[]} [visitorIn] - Array of visitor in counts per hour
 * @property {number[]} [visitorOut] - Array of visitor out counts per hour
 * @property {Object<string, {visitorIn: number[], visitorOut: number[]}>} [cctvData] - CCTV data object
 */

/**
 * @typedef {object} VisitorDataPeriod
 * @property {string} date - Date string
 * @property {number} [visitorToday] - Total visitors for the day
 */

/**
 * @typedef {object} VisitorChartProps
 * @property {boolean} isChecked - Indicates if individual CCTV data is selected
 * @property {VisitorDataDaily|VisitorDataPeriod[]} visitorData - Visitor data object or array
 * @property {string} chartType - Type of chart ("Bar", "Line", "Pie")
 * @property {string} timePeriod - Time period ("Daily", "Weekly", "Monthly")
 */

/**
 * @param {VisitorChartProps} props - Component props
 * @returns {React.JSX.Element|null} The VisitorChart component
 */
const VisitorChart = ({ isChecked, visitorData, chartType, timePeriod }) => {
  if (
    !visitorData ||
    (Array.isArray(visitorData) && visitorData.length === 0) ||
    (typeof visitorData === "object" && Object.keys(visitorData).length === 0)
  ) {
    return <p className="text-center text-gray-500">No data available</p>;
  }

  let labels = [];
  let visitorIn = [];
  let visitorOut = [];
  let visitorTotal = [];

  if (
    timePeriod === "Daily" &&
    typeof visitorData === "object" &&
    !Array.isArray(visitorData)
  ) {
    labels = Array.from({ length: 24 }, (_, i) => `${i}:00`);
    visitorIn = Array(24).fill(0);
    visitorOut = Array(24).fill(0);

    if (isChecked) {
      visitorIn = visitorData.visitorIn || Array(24).fill(0);
      visitorOut = visitorData.visitorOut || Array(24).fill(0);
    } else {
      Object.values(visitorData.cctvData || {}).forEach((cctv) => {
        cctv.visitorIn.forEach((count, index) => {
          visitorIn[index] += count;
        });
        cctv.visitorOut.forEach((count, index) => {
          visitorOut[index] += count;
        });
      });
    }
  } else if (
    (timePeriod === "Weekly" || timePeriod === "Monthly") &&
    Array.isArray(visitorData)
  ) {
    labels = visitorData.map((item) => item.date);
    visitorTotal = visitorData.map((item) => item.visitorToday || 0);
  }

  // Data untuk Bar dan Line Chart (Daily)
  const dailyData = {
    labels,
    datasets: [
      {
        label: "Visitor In",
        data: visitorIn,
        backgroundColor: "rgba(54, 162, 235, 0.6)",
        borderColor: "rgba(54, 162, 235, 1)",
        borderWidth: 1,
      },
      {
        label: "Visitor Out",
        data: visitorOut,
        backgroundColor: "rgba(255, 99, 132, 0.6)",
        borderColor: "rgba(255, 99, 132, 1)",
        borderWidth: 1,
      },
    ],
  };

  // Data untuk Bar dan Line Chart (Weekly & Monthly)
  const periodData = {
    labels,
    datasets: [
      {
        label: "Total Visitors",
        data: visitorTotal,
        backgroundColor: "rgba(75, 192, 192, 0.6)",
        borderColor: "rgba(75, 192, 192, 1)",
        borderWidth: 1,
      },
    ],
  };

  // Data untuk Pie Chart (Weekly & Monthly)
  const pieData = {
    labels,
    datasets: [
      {
        label: "Total Visitors",
        data: visitorTotal,
        backgroundColor: [
          "#36A2EB",
          "#FF6384",
          "#FFCE56",
          "#4BC0C0",
          "#9966FF",
          "#FF9F40",
        ],
      },
    ],
  };

  if (chartType === "Bar") {
    return <Bar data={timePeriod === "Daily" ? dailyData : periodData} />;
  } else if (chartType === "Line") {
    return <Line data={timePeriod === "Daily" ? dailyData : periodData} />;
  } else if (chartType === "Pie" && timePeriod !== "Daily") {
    return (
      <div className="h-[300px] flex justify-center">
        <Pie data={pieData} />
      </div>
    );
  }

  return null;
};

VisitorChart.propTypes = {
  isChecked: PropTypes.bool.isRequired,
  visitorData: PropTypes.oneOfType([
    PropTypes.shape({
      visitorIn: PropTypes.arrayOf(PropTypes.number),
      visitorOut: PropTypes.arrayOf(PropTypes.number),
      cctvData: PropTypes.objectOf(
        PropTypes.shape({
          visitorIn: PropTypes.arrayOf(PropTypes.number),
          visitorOut: PropTypes.arrayOf(PropTypes.number),
        }),
      ),
    }),
    PropTypes.arrayOf(
      PropTypes.shape({
        date: PropTypes.string.isRequired,
        visitorToday: PropTypes.number,
      }),
    ),
  ]).isRequired,
  chartType: PropTypes.oneOf(["Bar", "Line", "Pie"]).isRequired,
  timePeriod: PropTypes.oneOf(["Daily", "Weekly", "Monthly"]).isRequired,
};

export default VisitorChart;
