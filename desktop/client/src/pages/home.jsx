import axios from "axios";
import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { assets } from "@/assets/assets.js";
import { AppContent } from "@/context/appContext";
import ShowTime from "@/components/showTime";
import MenuCard from "@/components/menuCard.jsx";

/**
 *  @returns {React.JSX.Element} The Home component
 */
export default function Home() {
  const navigate = useNavigate();
  const {
    userData,
    backendUrl,
    setUserData,
    setIsLoggedin,
    isLoggedin,
    startScheduler,
    stopScheduler,
    isSchedulerStarted,
    setIsSchedulerStarted,
  } = useContext(AppContent);
  const [isLogoutClick, setIsLogoutClick] = useState(false);

  useEffect(() => {
    if (isLoggedin && userData.userId && !isSchedulerStarted) {
      startScheduler();
      setIsSchedulerStarted(true);
    }
  }, [isLoggedin, userData, isSchedulerStarted]);

  const logoutHandler = async () => {
    try {
      axios.defaults.withCredentials = true;
      const { data } = await axios.post(backendUrl + "/api/auth/logout");

      if (data.success) {
        stopScheduler(userData.userId);
        setIsLoggedin(false);
        setUserData(false);
        setIsLogoutClick(false);
        setIsSchedulerStarted(false);
        toast.success(data.message);
        navigate("/login");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="flex flex-col items-center justify-between w-screen h-screen p-8 bg-gradient-to-b from-white to-gray-100">
      <div className="flex items-center justify-between w-full max-w-5xl mb-6">
        <div className="flex flex-col">
          <h2 className="text-xl font-semibold text-gray-800">
            Hello, {userData ? userData.username : "Guest"}
          </h2>
          <div className="flex items-center gap-2 mt-1 text-gray-600">
            <img
              src={assets.location_icon}
              alt="Location"
              className="w-4 h-4"
            />
            <span className="text-sm">
              {userData ? userData.location : "Unknown"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-gray-700">
          <ShowTime className="text-lg font-medium" />
          <img src={assets.clock_icon} alt="Clock" className="w-5 h-5" />
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center">
        <img src={assets.logo_icon} alt="Logo" className="w-24 h-24 mb-2" />
        <h1 className="text-2xl font-bold text-gray-800">Visitor Counter</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-6 w-full max-w-4xl mt-8">
        <MenuCard
          onClick={() => navigate("/visitor-count")}
          icon={assets.cctv_icon}
          label="Counter"
          bgColor="bg-blue-500"
          hoverColor="hover:bg-blue-600"
        />
        <MenuCard
          onClick={() => navigate("/show-data")}
          icon={assets.chart_icon}
          label="Data"
          bgColor="bg-green-500"
          hoverColor="hover:bg-green-600"
        />
        <MenuCard
          onClick={() => navigate("/settings")}
          icon={assets.settings_icon}
          label="Settings"
          bgColor="bg-yellow-500"
          hoverColor="hover:bg-yellow-600"
        />
        <MenuCard
          onClick={() => navigate("/profile")}
          icon={assets.profile_icon}
          label="Profile"
          bgColor="bg-purple-500"
          hoverColor="hover:bg-purple-600"
        />
        <MenuCard
          onClick={() => setIsLogoutClick(true)}
          icon={assets.logout_icon}
          label="Logout"
          bgColor="bg-red-500"
          hoverColor="hover:bg-red-600"
        />

        <div className="flex flex-col items-center justify-center h-24 rounded-lg">
          <span className="text-sm font-semibold text-center text-gray-600">
            Smart visitor insights
            <br className="hidden md:block" /> powered by AI
          </span>
        </div>
      </div>

      <span className="mt-8 text-center text-sm text-gray-500 italic">
        Visitor Counter &copy; 2025
      </span>
      <span className="mt-1 text-xs text-gray-400 text-center">
        App version 1.0.0 — Build April 2025
      </span>

      {isLogoutClick && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="p-6 bg-white rounded-lg shadow-lg w-80">
            <h2 className="mb-2 text-lg font-bold text-gray-800">
              Confirm Logout
            </h2>
            <p className="text-sm text-gray-600">
              Are you sure you want to log out?
            </p>
            <div className="flex justify-between gap-4 mt-6">
              <button
                onClick={() => setIsLogoutClick(false)}
                className="w-full py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={logoutHandler}
                className="w-full py-2 text-sm font-medium text-white bg-red-500 rounded hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
