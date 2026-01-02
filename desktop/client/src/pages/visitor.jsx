// @ts-nocheck
import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppContent } from "../context/appContext";
import { toast } from "react-toastify";
import axios from "axios";

import { assets } from "@/assets/assets";
import CCTVStream from "@/components/cctvStream";
import Loading from "@/components/loading";
import DrawLine from "@/components/drawLine";

const Visitor = () => {
  axios.defaults.withCredentials = true;

  const { backendUrl } = useContext(AppContent);
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [isAddClick, setIsAddClick] = useState(false);
  const [cctvUrl, setCctvUrl] = useState("");
  const [cctvName, setCctvName] = useState("");

  const [isCctvAvailable, setIsCctvAvailable] = useState(false);
  const [cctvData, setCctvData] = useState([]);
  const [cctvDataUpdate, setCctvDataUpdate] = useState({
    old_name: null,
    name: null,
    link: null,
  });
  const [cctvDataDelete, setCctvDataDelete] = useState({ name: null });
  const [oldName, setOldName] = useState(null);
  const [isUpdateClick, setIsUpdateClick] = useState(false);
  const [isDeleteClick, setIsDeleteClick] = useState(false);
  const [isModifyClick, setIsModifyClick] = useState(false);
  const [selectedCctvName, setSelectedCctvName] = useState(null);
  const [streamKey, setStreamKey] = useState(Date.now());

  const handleRefreshStream = () => {
    setStreamKey(Date.now());
  };

  const fetchCCTVData = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/flask/get_all_cctv");

      if (data.success && data.data.length > 0) {
        setCctvData(data.data);
        setIsCctvAvailable(true);
        if (selectedCctvName) {
          const updated = data.data.find((c) => c.name === selectedCctvName);
          setSelectedCctvName(updated ? updated.name : data.data[0].name);
        } else {
          setSelectedCctvName(data.data[0].name);
        }
      } else {
        setCctvData([]);
        setIsCctvAvailable(false);
        setSelectedCctvName(null);
      }
    } catch {
      toast.warning("No CCTV available");
    }
  };

  useEffect(() => {
    fetchCCTVData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onAddHandler = async (e) => {
    e.preventDefault();

    if (cctvData.length >= 8) {
      return toast.error("You can't add more than 8 CCTV");
    }

    setIsLoading(true);

    try {
      const { data } = await axios.post(backendUrl + "/api/flask/add_cctv", {
        name: cctvName,
        link: cctvUrl,
      });

      if (data.success) {
        toast.success(data.message);
        setIsAddClick(false);
        fetchCCTVData();
        setCctvName("");
        setCctvUrl("");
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
   * @param {React.MouseEvent<HTMLImageElement, MouseEvent>} e - Event
   * @param {string} name - CCTV name
   */
  const onUpdateClick = async (e, name) => {
    e.preventDefault();

    setIsUpdateClick(true);

    try {
      const { data } = await axios.get(
        `${backendUrl}/api/flask/get_cctv_by_name?name=${encodeURIComponent(name)}`,
      );

      if (data.success) {
        setCctvDataUpdate({
          old_name: data.data.name || "",
          name: data.data.name || "",
          link: data.data.link || "",
        });
        setOldName(data.data.name || "");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => {
    if (isUpdateClick && cctvDataUpdate) {
      setCctvDataUpdate((prev) => ({
        ...prev,
        name: cctvDataUpdate.name || "",
        link: cctvDataUpdate.link || "",
      }));
    }
  }, [isUpdateClick, cctvDataUpdate]);

  const onUpdateHandler = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data } = await axios.patch(
        backendUrl + "/api/flask/update_cctv",
        {
          old_cctvName: oldName,
          new_cctvName: cctvDataUpdate.name,
          link: cctvDataUpdate.link,
        },
      );

      console.log(cctvDataUpdate);

      if (data.success) {
        toast.success(data.message);
        setSelectedCctvName(cctvDataUpdate.name);
        fetchCCTVData();
        setCctvDataUpdate({ old_name: null, name: null, link: null });
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsUpdateClick(false);
      setIsLoading(false);
    }
  };

  /**
   * @param {React.MouseEvent<HTMLImageElement, MouseEvent>} e - Event
   * @param {string} name - CCTV name
   */
  const onDeleteClick = (e, name) => {
    e.preventDefault();
    setIsDeleteClick(true);
    setCctvDataDelete({ name: name });
  };

  /**
   * @param {React.MouseEvent<HTMLButtonElement, MouseEvent>} e - Event
   */
  const onDeleteHandler = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data } = await axios.post(backendUrl + "/api/flask/delete_cctv", {
        cctvName: encodeURIComponent(cctvDataDelete.name),
      });

      if (data.success) {
        toast.success(data.message);
        fetchCCTVData();
        setCctvDataDelete({ name: null });
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsDeleteClick(false);
      setIsLoading(false);
    }
  };

  const onPlayAllStream = async () => {
    if (!isCctvAvailable) return toast.error("No CCTV available to stream");
    setIsLoading(true);

    try {
      const { data } = await axios.post(
        backendUrl + "/api/flask/start_all_video_feed",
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

  const onStopAllStream = async () => {
    if (!isCctvAvailable) return toast.error("No CCTV available to stop");
    setIsLoading(true);

    try {
      const { data } = await axios.post(
        backendUrl + "/api/flask/stop_all_video_feed",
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
    <div className="grid grid-cols-[30%_70%] h-screen">
      <div className="relative flex flex-col p-4 bg-white border-r border-black">
        <div
          className="absolute flex items-center gap-2 cursor-pointer top-4 left-4"
          onClick={() => navigate(-1)}
        >
          <img src={assets.arrowleft_icon} alt="Back" className="w-4 h-4" />
          <p className="text-sm font-medium text-gray-600 hover:underline">
            Back
          </p>
        </div>

        <div className="flex items-center justify-between mt-12">
          <h1 className="text-lg font-semibold text-gray-800">Add CCTV</h1>
          <div className="flex items-center gap-x-3">
            <div className="relative group">
              <img
                src={assets.refresh_icon}
                alt="Play"
                onClick={handleRefreshStream}
                className="w-7 h-7 cursor-pointer"
              />
              <span className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-white text-black border-2 border-gray-600 text-xs px-3 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                Refresh Stream
              </span>
            </div>

            <div className="relative group">
              <img
                src={assets.play_icon}
                alt="Play"
                onClick={() => onPlayAllStream()}
                className="w-7 h-7 cursor-pointer"
              />
              <span className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-white text-black border-2 border-gray-600 text-xs px-3 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                Start All CCTV
              </span>
            </div>

            <div className="relative group">
              <img
                src={assets.pause_icon}
                alt="Pause"
                onClick={() => onStopAllStream()}
                className="w-7 h-7 cursor-pointer"
              />
              <span className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-white text-black border-2 border-gray-600 text-xs px-3 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                Pause All CCTV
              </span>
            </div>

            <div className="relative group">
              <img
                src={assets.add_icon}
                alt="Add"
                onClick={() => setIsAddClick(true)}
                className="w-10 h-10 cursor-pointer"
              />
              <span className="absolute bottom-10 left-1/4 -translate-x-1/2 bg-white text-black border-2 border-gray-600 text-xs px-3 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                Add New CCTV
              </span>
            </div>
          </div>
        </div>

        <span className="mt-1 text-xs text-gray-600">
          * Consider refresh the stream if the video feed is not showing
        </span>

        <hr className="mt-4 border-t-2 border-black" />

        {isCctvAvailable && (
          <div className="mt-2 overflow-y-auto max-h-[75%] pr-2">
            {cctvData.map((cctv, index) => (
              <div
                key={index}
                className={`flex items-center justify-between w-full mt-4 p-2 rounded cursor-pointer relative ${selectedCctvName === cctv.name ? "bg-blue-200" : "bg-white"}`}
                onClick={() => setSelectedCctvName(cctv.name)}
              >
                <h1 className="text-lg font-semibold text-gray-800 text-left">
                  {cctv.name}
                </h1>

                {selectedCctvName === cctv.name && (
                  <div className="flex gap-4 flex-shrink-0 relative z-10">
                    <div className="relative group">
                      <img
                        src={assets.draw_icon}
                        onClick={() => setIsModifyClick(true)}
                        alt="Draw Line"
                        className="w-6 h-6 cursor-pointer"
                      />
                      <span
                        className="absolute right-full ml-2 top-1/2 -translate-y-1/2
                                                bg-white text-black border border-gray-600 text-xs px-2 py-1 rounded
                                                opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none
                                                whitespace-nowrap shadow-md"
                      >
                        Draw Lines
                      </span>
                    </div>

                    <div className="relative group">
                      <img
                        src={assets.edit_icon}
                        onClick={(e) => onUpdateClick(e, cctv.name)}
                        alt="Edit CCTV"
                        className="w-6 h-6 cursor-pointer"
                      />
                      <span
                        className="absolute right-full ml-2 top-1/2 -translate-y-1/2
                                                bg-white text-black border border-gray-600 text-xs px-2 py-1 rounded
                                                opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none
                                                whitespace-nowrap shadow-md"
                      >
                        Edit CCTV Data
                      </span>
                    </div>

                    <div className="relative group">
                      <img
                        src={assets.trash_icon}
                        onClick={(e) => onDeleteClick(e, cctv.name)}
                        alt="Delete CCTV"
                        className="w-6 h-6 cursor-pointer"
                      />
                      <span
                        className="absolute right-full ml-2 top-1/2 -translate-y-1/2
                                                bg-white text-black border border-gray-600 text-xs px-2 py-1 rounded
                                                opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none
                                                whitespace-nowrap shadow-md"
                      >
                        Delete CCTV
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-center bg-white border-l border-black">
        {selectedCctvName ? (
          <CCTVStream key={streamKey} cctvName={selectedCctvName} />
        ) : (
          <p>Select a CCTV to stream</p>
        )}
      </div>

      {isAddClick && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-20">
          <div className="p-6 bg-white rounded-lg shadow-lg w-[34%]">
            <img
              src={assets.cancel_icon}
              className="w-5 h-5 cursor-pointer justify-self-end"
              alt=""
              onClick={() => setIsAddClick(false)}
            />
            <h2 className="mb-1 text-lg font-bold text-black justify-self-center">
              Add CCTV Stream
            </h2>
            <h3 className="mb-4 text-sm text-black justify-self-center">
              Please insert your CCTV Stream URL
            </h3>

            <form onSubmit={onAddHandler}>
              <label className="block mb-1 text-sm font-bold text-black">
                CCTV Name
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
                placeholder="CCTV_1"
                onChange={(e) => setCctvName(e.target.value.replace(/\s/g, ""))}
                required
                value={cctvName}
                name="cctvName"
                id="cctvName"
              />
              <p className="mb-2 text-xs text-gray-600">
                * Use `quot;` instead of spaces
              </p>

              <label className="block mb-1 text-sm font-bold text-black">
                CCTV URL
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
                placeholder="http://username:password@NVR_IP:port/StreamName "
                onChange={(e) => setCctvUrl(e.target.value.replace(/\s/g, ""))}
                required
                value={cctvUrl}
                name="cctvUrl"
                id="cctvUrl"
              />
              <p className="mb-2 text-xs text-gray-600">
                * Example :{" "}
                <span className="font-mono text-gray-700">
                  rtsp://admin:password@192.168.1.100:554/stream1
                </span>
              </p>

              <button
                type="submit"
                className="flex items-center justify-center w-2/6 px-4 py-2 mx-auto mt-8 text-sm font-semibold text-white bg-blue-500 rounded hover:bg-blue-600"
              >
                Save
              </button>
            </form>
          </div>
        </div>
      )}

      {isUpdateClick && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-20">
          <div className="p-6 bg-white rounded-lg shadow-lg w-[34%]">
            <img
              src={assets.cancel_icon}
              className="w-5 h-5 cursor-pointer justify-self-end"
              alt=""
              onClick={() => setIsUpdateClick(false)}
            />
            <h2 className="mb-1 text-lg font-bold text-black justify-self-center">
              Edit CCTV Stream
            </h2>

            <form onSubmit={onUpdateHandler}>
              <label className="block mb-1 text-sm font-bold text-black">
                CCTV Name
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
                placeholder="CCTV 1"
                onChange={(e) =>
                  setCctvDataUpdate({ ...cctvDataUpdate, name: e.target.value })
                }
                value={cctvDataUpdate.name ?? ""}
                onKeyDown={(e) => e.key === " " && e.preventDefault()}
                name="cctvName"
                id="cctvName"
              />
              <p className="mb-2 text-xs text-gray-600">
                * Use `quot;` instead of spaces
              </p>

              <label className="block mb-1 text-sm font-bold text-black">
                CCTV URL
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
                placeholder="http://username:password@NVR_IP:port/StreamName"
                onChange={(e) =>
                  setCctvDataUpdate({ ...cctvDataUpdate, link: e.target.value })
                }
                value={cctvDataUpdate.link ?? ""}
                onKeyDown={(e) => e.key === " " && e.preventDefault()}
                name="cctvLink"
                id="cctvLink"
              />
              <p className="mb-2 text-xs text-gray-600">
                * Example :{" "}
                <span className="font-mono text-gray-700">
                  rtsp://admin:password@192.168.1.100:554/stream1
                </span>
              </p>

              <button
                type="submit"
                className="flex items-center justify-center w-2/6 px-4 py-2 mx-auto mt-8 text-sm font-semibold text-white bg-blue-500 rounded hover:bg-blue-600"
              >
                Update
              </button>
            </form>
          </div>
        </div>
      )}

      {isDeleteClick && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-20">
          <div className="p-8 bg-white rounded-lg shadow-lg w-[25%]">
            <div className="mb-4 flex justify-center">
              <h2 className="text-lg font-bold text-black">
                Delete CCTV Stream
              </h2>
            </div>

            <h3 className="text-sm text-gray-600">
              Are you sure want to delete {cctvDataDelete?.name} stream?
            </h3>
            <div className="flex justify-center gap-2 mt-6">
              <button
                onClick={() => setIsDeleteClick(false)}
                className="w-32 px-4 py-2 text-sm font-semibold text-gray-600 bg-gray-200 rounded-sm hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={onDeleteHandler}
                className="w-32 px-4 py-2 text-sm font-semibold text-white bg-red-500 rounded-sm hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {isLoading && <Loading />}

      {isModifyClick && (
        <DrawLine
          cctvName={selectedCctvName}
          isModifyClick={isModifyClick}
          setIsModifyClick={setIsModifyClick}
        />
      )}
    </div>
  );
};

export default Visitor;
