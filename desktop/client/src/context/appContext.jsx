/* eslint-disable react-refresh/only-export-components */
import axios from "axios";
import React, { createContext, useEffect, useState, useCallback } from "react";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import Proptypes from "prop-types";
import { toast } from "react-toastify";

import axiosInstance from "@/libs/axiosInstance";

/**
 * @typedef {object} AppContextValue
 * @property {string} backendUrl - Backend URL
 * @property {boolean} isLoggedin - Login status
 * @property {Function} setIsLoggedin - Set login status
 * @property {object|boolean} userData - User data object or false
 * @property {Function} setUserData - Set user data
 * @property {Function} getUserData - Fetch user data
 * @property {string} fingerprint - Device fingerprint
 * @property {Function} setFingerprint - Set device fingerprint
 * @property {Function} startScheduler - Start scheduler function
 * @property {Function} stopScheduler - Stop scheduler function
 * @property {boolean} loading - Loading state
 * @property {boolean} isSchedulerStarted - Scheduler started state
 * @property {Function} setIsSchedulerStarted - Set scheduler started state
 */

/** @type {React.Context<AppContextValue>} */
export const AppContent = createContext({
  backendUrl: "",
  fingerprint: "",
  getUserData: async () => {},
  isLoggedin: false,
  setIsLoggedin: () => {},
  userData: false,
  setUserData: () => {},
  setFingerprint: () => {},
  startScheduler: async () => {},
  stopScheduler: async () => {},
  loading: true,
  isSchedulerStarted: false,
  setIsSchedulerStarted: () => {},
});

/**
 * @typedef {object} AppContextProviderProps
 * @property {React.ReactNode} children - Child components
 */

/**
 * @param {AppContextProviderProps} props - Props for the AppContextProvider
 * @returns {React.JSX.Element} The AppContextProvider component
 */
export const AppContextProvider = (props) => {
  axios.defaults.withCredentials = true;

  const backendUrl = import.meta.env.VITE_SERVER_BACKEND_URL;
  const [isLoggedin, setIsLoggedin] = useState(false);
  const [userData, setUserData] = useState(false);
  const [fingerprint, setFingerprint] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSchedulerStarted, setIsSchedulerStarted] = useState(false);

  const fetchUserData = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/user/data`);
      if (data.success) {
        setUserData(data.userData);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  }, [backendUrl]);

  useEffect(() => {
    const init = async () => {
      try {
        const fp = await FingerprintJS.load();
        const result = await fp.get();
        const fingerprint = result.visitorId;
        setFingerprint(fingerprint);

        console.log(fingerprint);

        const { data } = await axiosInstance.get("/api/auth/is-auth", {
          headers: { "device-fingerprint": fingerprint },
        });

        if (data.success) {
          setIsLoggedin(true);
          await fetchUserData();
        } else {
          setIsLoggedin(false);
        }
      } catch (error) {
        console.log("Error: Failed to check auth", error);
      } finally {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        setLoading(false);
      }
    };

    init();
  }, [fetchUserData]);

  const startScheduler = async () => {
    try {
      if (!isSchedulerStarted) {
        await axios.get(backendUrl + "/api/flask/start_scheduler");
      }
    } catch {
      console.log("Error : Failed to start scheduler");
    }
  };

  /**@param {string} userId */
  /**
   * Stop the scheduler
   * @param {string} userId - User ID
   * @returns {Promise<void>}
   */
  const stopScheduler = async (userId) => {
    try {
      await axios.get(
        backendUrl + "/api/flask/disable_scheduler?userId=" + userId,
      );
    } catch {
      console.log("Error : Failed to stop scheduler");
    }
  };

  const value = {
    backendUrl,
    isLoggedin,
    setIsLoggedin,
    userData,
    setUserData,
    getUserData: fetchUserData,
    fingerprint,
    setFingerprint,
    startScheduler,
    stopScheduler,
    loading,
    isSchedulerStarted,
    setIsSchedulerStarted,
  };

  return (
    <AppContent.Provider value={value}>{props.children}</AppContent.Provider>
  );
};

AppContextProvider.propTypes = {
  children: Proptypes.node.isRequired,
};
