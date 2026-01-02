import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import dayjs from "dayjs";
import moment from "moment";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { AppContent } from "@/context/appContext";
import { assets } from "@/assets/assets";
import DrawLine from "@/components/drawLine";
import DateTimePicker from "@/components/timePicker";
import NoteHardware from "@/components/noteHardware";
import Loading from "@/components/loading";

const Settings = () => {
  axios.defaults.withCredentials = true;

  const navigate = useNavigate();
  const { backendUrl } = useContext(AppContent);

  const [startTime, setStartTime] = useState([new Date(2021, 12, 12, 5, 0, 0)]);
  const [endTime, setEndTime] = useState([new Date(2021, 12, 12, 5, 0, 0)]);
  const [cctvName, setCctvName] = useState("");
  const [cctvList, setCctvList] = useState([]);
  const [useGpu, setUseGpu] = useState(false);
  const [autoRun, setAutoRun] = useState(false);

  const [isModifyClick, setIsModifyClick] = useState(false);
  const [isInfoClick, setIsInfoClick] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchCCTVList = async () => {
      try {
        const { data } = await axios.get(
          `${backendUrl}/api/flask/get_all_cctv_name`,
        );

        if (data.success) {
          setCctvList(data.data);
          setCctvName(data.data[0]);
        } else {
          setCctvList(null);
        }
      } catch (error) {
        toast.error(error.message);
      }
    };

    fetchCCTVList();
  }, [backendUrl]);

  useEffect(() => {
    const getGPUStatus = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/flask/get_gpu`);

        if (data.success) {
          setUseGpu(data.data.use_gpu);
        } else {
          setUseGpu(false);
        }
      } catch (error) {
        toast.error(error.message);
      }
    };

    getGPUStatus();
  }, [backendUrl]);

  useEffect(() => {
    const getAutoRunStatus = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/flask/get_autorun`);

        if (data.success) {
          setAutoRun(data.autorun);
        } else {
          setAutoRun(false);
        }
      } catch (error) {
        toast.error(error.message);
      }
    };

    getAutoRunStatus();
  }, [backendUrl]);

  /**
   * @param {string} date - Time string in "HH:mm" format
   * @returns {Date} - Converted Date object
   */
  function convertDate(date) {
    const dateObject = moment(
      `2025-03-26 ${date}`,
      "YYYY-MM-DD HH:mm",
      "Asia/Jakarta",
    );
    return dateObject.toDate();
  }

  useEffect(() => {
    const getSchedule = async () => {
      try {
        const { data } = await axios.get(
          `${backendUrl}/api/flask/get_schedule`,
        );

        if (data.success) {
          setStartTime([convertDate(data.start_time)]);
          setEndTime([convertDate(data.stop_time)]);
        } else {
          setStartTime([]);
          setEndTime([]);
        }
      } catch (error) {
        toast.error(error.message);
      }
    };

    getSchedule();
  }, [backendUrl]);

  /**
   * @param {React.ChangeEvent<HTMLInputElement>} e - Input change event
   */
  const useGPUHandler = async (e) => {
    setIsLoading(true);
    e.preventDefault();

    try {
      const { data } = await axios.post(backendUrl + "/api/flask/set_gpu", {
        use_gpu: !useGpu,
      });

      if (data.success) {
        setUseGpu(data.use_gpu);
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * @param {React.ChangeEvent<HTMLInputElement>} e - Input change event
   */
  const useAutoRunHandler = async (e) => {
    setIsLoading(true);
    e.preventDefault();

    try {
      const { data } = await axios.post(backendUrl + "/api/flask/set_autorun", {
        autorun: !autoRun,
      });

      if (data.success) {
        setAutoRun(data.autorun);
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * @param {React.FormEvent<HTMLFormElement>} e - Form event
   */
  const saveTimeHandler = async (e) => {
    e.preventDefault();

    const start = Array.isArray(startTime) ? startTime[0] : startTime;
    const end = Array.isArray(endTime) ? endTime[0] : endTime;

    if (!start || !end) {
      toast.error("Missing required fields");
      return;
    }

    setIsLoading(true);

    try {
      const formattedStartTime = dayjs(start).format("HH:mm");
      const formattedEndTime = dayjs(end).format("HH:mm");
      const { data } = await axios.post(
        `${backendUrl}/api/flask/set_schedule`,
        { start_time: formattedStartTime, stop_time: formattedEndTime },
      );

      if (data.success) {
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center w-screen min-h-screen p-4 bg-gray-50">
      <div
        className="absolute flex items-center gap-2 cursor-pointer top-4 left-4"
        onClick={() => navigate(-1)}
      >
        <img src={assets.arrowleft_icon} alt="Back" className="w-4 h-4" />
        <p className="text-sm font-medium text-gray-600 hover:underline">
          Back
        </p>
      </div>

      <div className="flex justify-center w-full mt-2">
        <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 w-full md:w-[80%]">
        <div className="bg-white p-5 rounded-xl shadow-md">
          <div className="flex items-center gap-2 mb-3">
            <img src={assets.clock_icon} alt="Clock" className="w-5 h-5" />
            <h2 className="text-base font-semibold text-gray-700">
              Operational Time
            </h2>
          </div>

          <div className="flex items-center gap-4 mb-4">
            <span className="text-sm">Stream Scheduler</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={autoRun}
                onChange={useAutoRunHandler}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:left-1 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>

          <form onSubmit={saveTimeHandler}>
            <div className="grid grid-cols-2 gap-4">
              <DateTimePicker
                label="Start Time"
                value={startTime}
                onChange={(value) => setStartTime(value)}
              />
              <DateTimePicker
                label="End Time"
                value={endTime}
                onChange={(value) => setEndTime(value)}
              />
            </div>

            <button
              type="submit"
              disabled={!autoRun}
              className={`flex items-center justify-center w-1/4 px-4 py-2 mt-4 text-sm text-white rounded-md shadow ${!autoRun ? "bg-gray-400 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-600"}`}
            >
              {" "}
              Save
            </button>
          </form>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-md">
          <div className="flex items-center gap-2 mb-3">
            <img
              src={assets.hardware_icon}
              alt="Hardware"
              className="w-5 h-5"
            />
            <h2 className="text-base font-semibold text-gray-700">Hardware</h2>
            <img
              src={assets.info_icon}
              className="w-4 h-4 cursor-pointer"
              onClick={() => setIsInfoClick(true)}
            />
          </div>

          <div className="flex items-center gap-4 mb-4">
            <span className="text-sm">Use GPU</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={useGpu}
                onChange={useGPUHandler}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-5 after:absolute after:top-0.5 after:left-1 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
        </div>

        <div className="col-span-1 md:col-span-2 bg-white p-5 rounded-xl shadow-md">
          <div className="flex items-center gap-2 mb-3">
            <img
              src={assets.draw_area_icon}
              alt="Detection"
              className="w-5 h-5"
            />
            <h2 className="text-base font-semibold text-gray-700">
              Area of Detection
            </h2>
          </div>
          <p className="mb-4 text-sm text-gray-600">
            Select your area of detection to count visitors on your registered
            CCTV
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col">
              <label className="mb-1 text-sm">Select CCTV</label>
              <select
                value={cctvName}
                onChange={(e) => setCctvName(e.target.value)}
                className="p-2 border-2 border-gray-300 rounded outline-none text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
              >
                {cctvList.length > 0 ? (
                  cctvList.map((cctv, index) => (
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

            {cctvList.length > 0 && (
              <div
                onClick={() => setIsModifyClick(true)}
                className="flex flex-col"
              >
                <label className="mb-1 text-sm">Modify Area</label>
                <div className="relative">
                  <input
                    type="text"
                    className="w-full p-2 pr-10 text-sm border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
                  />
                  <img
                    src={assets.edit_icon}
                    className="absolute w-4 h-4 text-gray-500 -translate-y-1/2 cursor-pointer right-3 top-1/2"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <span className="mt-10 text-center text-sm text-gray-500 italic">
        Visitor Counter &copy; 2025
      </span>
      <span className="mt-1 text-xs text-gray-400 text-center">
        App version 1.0.0 — Build April 2025
      </span>

      {isModifyClick && (
        <DrawLine
          cctvName={cctvName}
          isModifyClick={isModifyClick}
          setIsModifyClick={setIsModifyClick}
        />
      )}

      {isInfoClick && <NoteHardware setIsInfoClick={setIsInfoClick} />}

      {isLoading && <Loading />}
    </div>
  );
};

export default Settings;
