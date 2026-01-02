import React, { useContext, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import ShowTime from "./showTime";
import axios from "axios";

import { AppContent } from "@/context/appContext";

/**
 * @typedef {object} CCTVStreamProps
 * @property {string} cctvName - Name of the CCTV camera
 */

/**
 * DrawLine component for drawing entry and exit lines on CCTV stream
 * @param {CCTVStreamProps} props - Component props
 * @returns {React.JSX.Element} The DrawLine component
 */
// @ts-ignore
const CCTVStream = React.memo(({ cctvName = "" }) => {
  const { backendUrl } = useContext(AppContent);
  const flaskUrl = import.meta.env.VITE_FLASK_BACKEND_URL;
  const streamUrl = `${flaskUrl}/video_feed?cctvName=${encodeURIComponent(cctvName)}&t=${Date.now()}`;

  const imgRef = useRef(null);
  const [data, setData] = useState(null);
  const date = new Date().toISOString().split("T")[0];
  const hour = new Date().getHours();
  const [isStreamLoaded, setIsStreamLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 5;

  useEffect(() => {
    /**
     * @returns {Promise<void>}
     */
    const fetchData = async () => {
      const url = `${backendUrl}/api/visitor/daily/${date}?cctvName=${encodeURIComponent(cctvName)}`;
      try {
        const response = await axios.get(url);

        if (response.data.success) {
          setData(response.data.visitor);
        } else {
          setData(null);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();

    const interval = setInterval(fetchData, 5000);

    return () => clearInterval(interval);
  }, [date, cctvName, backendUrl]);

  /**
   * @returns {void}
   */
  const handleError = () => {
    setIsStreamLoaded(false);

    if (retryCount < maxRetries) {
      setTimeout(() => {
        if (imgRef.current) {
          imgRef.current.src = streamUrl + `&t=${Date.now()}`;
          setRetryCount((prev) => prev + 1);
        }
      }, 3000);
    }
  };

  /**
   * @returns {void}
   */
  const handleLoad = () => {
    setIsStreamLoaded(true);
    setRetryCount(0);
  };

  return (
    <div className="relative flex items-center justify-center w-full h-screen bg-black">
      {!isStreamLoaded && (
        <div className="absolute z-10 flex flex-col items-center justify-center w-full h-full gap-4">
          <div className="w-12 h-12 mb-2 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
          <p className="text-white text-lg">Loading Stream...</p>
        </div>
      )}

      <img
        ref={imgRef}
        src={streamUrl}
        alt={`CCTV Stream - ${cctvName}`}
        className="object-cover w-full h-full z-0"
        onLoad={handleLoad}
        onError={handleError}
      />

      <div className="absolute p-4 text-white bg-gray-900 top-4 right-4 bg-opacity-80 z-50">
        <h2 className="text-lg font-bold">
          Total Visitor:{" "}
          {data?.cctvData?.[cctvName]?.visitorTotal ?? "Loading..."}
        </h2>
        <p className="flex flex-row gap-1 text-sm">
          Time: <ShowTime className="text-sm" />
        </p>
        <p className="text-sm">
          Visitor In:{" "}
          {data?.cctvData?.[cctvName]?.visitorIn?.[hour] ?? "Loading..."}
        </p>
        <p className="text-sm">
          Visitor Out:{" "}
          {data?.cctvData?.[cctvName]?.visitorOut?.[hour] ?? "Loading..."}
        </p>
      </div>
    </div>
  );
});

CCTVStream.displayName = "CCTVStream";

// @ts-ignore
CCTVStream.propTypes = {
  cctvName: PropTypes.string,
};

export default CCTVStream;
