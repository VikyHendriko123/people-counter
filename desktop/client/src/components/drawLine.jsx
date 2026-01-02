import React, {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useContext,
  useCallback,
} from "react";
import { AppContent } from "../context/appContext";
import { toast } from "react-toastify";
import axios from "axios";
import PropTypes from "prop-types";
import Loading from "./loading";
import { assets } from "../assets/assets";
import NoteLine from "./noteLine";

/**
 * @typedef {object} Point
 * @property {number} x - X coordinate
 * @property {number} y - Y coordinate
 */

/**
 * @typedef {object} Lines
 * @property {Point[]} entry - Entry line points
 * @property {Point[]} exit - Exit line points
 */

/**
 * @typedef {object} DrawLineProps
 * @property {string} cctvName - Name of the CCTV camera
 * @property {boolean} isModifyClick - Whether modify mode is active
 * @property {Function} setIsModifyClick - Function to set modify click state
 */

/**
 * @param {DrawLineProps} props - Component props
 * @returns {React.JSX.Element} The DrawLine component
 */
const DrawLine = ({
  cctvName = "",
  isModifyClick = false,
  setIsModifyClick = () => {},
}) => {
  axios.defaults.withCredentials = true;

  const { backendUrl } = useContext(AppContent);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  /** @type {[Lines, Function]} */
  const [lines, setLines] = useState({ entry: [], exit: [] });
  const [drawing, setDrawing] = useState(false);
  /** @type {[Point[], Function]} */
  const [currentLine, setCurrentLine] = useState([]);
  const [lineType, setLineType] = useState("entry");
  const [videoSize, setVideoSize] = useState({ width: 1, height: 1 });
  const [isLoading, setIsLoading] = useState(false);
  const [isInfoClick, setIsInfoClick] = useState(false);
  const streamUrl = `${backendUrl}/api/flask/get_video_for_lines?cctvName=${cctvName}`;

  /**
   * @returns {void}
   */
  const handleClose = useCallback(() => {
    setIsModifyClick(false);
    if (imgRef.current) imgRef.current.src = "";
  }, [setIsModifyClick]);

  /**
   * @returns {void}
   */
  const drawLines = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (lines.entry.length === 2) {
      ctx.strokeStyle = "blue";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lines.entry[0].x, lines.entry[0].y);
      ctx.lineTo(lines.entry[1].x, lines.entry[1].y);
      ctx.stroke();
    }

    if (lines.exit.length === 2) {
      ctx.strokeStyle = "red";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lines.exit[0].x, lines.exit[0].y);
      ctx.lineTo(lines.exit[1].x, lines.exit[1].y);
      ctx.stroke();
    }
  }, [lines]);

  useEffect(() => {
    if (!isModifyClick) {
      if (imgRef.current) imgRef.current.src = "";
    }
  }, [isModifyClick]);

  useEffect(() => {
    const fetchLines = async () => {
      try {
        const { data } = await axios.get(
          `${backendUrl}/api/flask/get_lines?cctvName=${cctvName}`,
        );

        if (data.success) {
          const canvas = canvasRef.current;
          if (!canvas) return;

          const scaleX = canvas.width / videoSize.width;
          const scaleY = canvas.height / videoSize.height;

          /**
           * @param {Point[]} line - Line points to scale
           * @returns {Point[]} Scaled line points
           */
          const scaleLine = (line) =>
            line.map((point) => ({
              x: Math.round(point.x * scaleX),
              y: Math.round(point.y * scaleY),
            }));

          setLines({
            entry: scaleLine(data.entryLine || []),
            exit: scaleLine(data.exitLine || []),
          });
        }
      } catch (error) {
        console.error("Failed to fetch lines:", error);
        toast.warning("CCTV stream url is invalid");
      }
    };

    if (isModifyClick) {
      fetchLines();
    }
  }, [isModifyClick, videoSize, backendUrl, cctvName]);

  useLayoutEffect(() => {
    if (
      canvasRef.current &&
      (lines.entry.length > 0 || lines.exit.length > 0)
    ) {
      setTimeout(drawLines, 100);
    }
  }, [lines, drawLines]);

  /**
   * @param {React.MouseEvent<HTMLCanvasElement>} e - Mouse event
   * @returns {void}
   */
  const handleMouseDown = (e) => {
    if (drawing) return;
    setDrawing(true);
    const rect = canvasRef.current.getBoundingClientRect();
    setCurrentLine([{ x: e.clientX - rect.left, y: e.clientY - rect.top }]);
  };

  /**
   * @param {React.MouseEvent<HTMLCanvasElement>} e - Mouse event
   * @returns {void}
   */
  const handleMouseUp = (e) => {
    setDrawing(false);
    const rect = canvasRef.current.getBoundingClientRect();
    const newPoint = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (currentLine.length === 1) {
      const newLine = [...currentLine, newPoint];

      setLines((prev) => ({
        ...prev,
        [lineType]: newLine,
      }));

      setCurrentLine([]);
      setTimeout(drawLines, 50);
    }
  };

  /**
   * @returns {Promise<void>}
   */
  const handleSave = async () => {
    if (lines.entry.length !== 2 || lines.exit.length !== 2) {
      toast.error("You must draw both entry and exit lines");
      return;
    }
    const scaleX = videoSize.width / canvasRef.current.width;
    const scaleY = videoSize.height / canvasRef.current.height;

    /**
     * @param {Point[]} line - Line points to convert
     * @returns {Point[]} Converted line points
     */
    const convertLine = (line) =>
      line.map((point) => ({
        x: Math.round(point.x * scaleX),
        y: Math.round(point.y * scaleY),
      }));

    const payload = {
      entryLine: convertLine(lines.entry),
      exitLine: convertLine(lines.exit),
      cctvName: cctvName,
    };

    try {
      setIsLoading(true);
      const response = await fetch(`${backendUrl}/api/flask/save_lines`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (result.success) {
        toast.success(result.message);
        handleClose();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("Error saving lines: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * @returns {void}
   */
  const handleClear = () => {
    setLines({ entry: [], exit: [] });

    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }, 0);
  };

  /**
   * @param {React.SyntheticEvent<HTMLImageElement>} e - Image load event
   * @returns {void}
   */
  const handleImageLoad = (e) => {
    const canvas = canvasRef.current;
    if (canvas && imgRef.current) {
      canvas.width = imgRef.current.clientWidth;
      canvas.height = imgRef.current.clientHeight;
    }

    setVideoSize({
      // @ts-ignore
      width: e.target.naturalWidth,
      // @ts-ignore
      height: e.target.naturalHeight,
    });
  };

  return (
    <div className="fixed top-0 left-0 flex items-center justify-center w-full h-full bg-black bg-opacity-50 z-50">
      <div className="relative bg-white p-4 rounded shadow-lg w-[800px] h-[600px] flex flex-col">
        <div className="flex flex-row mb-2">
          <h2 className="text-lg font-bold">Draw Entry and Exit Lines</h2>
          <div className="relative group">
            <img
              src={assets.info_icon}
              onClick={() => setIsInfoClick(true)}
              className="w-6 h-6 cursor-pointer ml-2"
              alt="Info"
            />
            <span className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-white text-black border-2 border-gray-600 text-xs px-3 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              Draw Line Example
            </span>
          </div>
        </div>

        <div className="mb-1">
          <label htmlFor="lineTypeSelect" className="mr-2 font-medium">
            Select Line Type:
          </label>
          <select
            id="lineTypeSelect"
            value={lineType}
            onChange={(e) => setLineType(e.target.value)}
            className="p-2 border border-gray-300 rounded"
          >
            <option value="entry">Entry Line (Blue)</option>
            <option value="exit">Exit Line (Red)</option>
          </select>
        </div>

        <span className="mb-1 text-xs text-red-500">
          * Drag mouse to draw line
        </span>

        <div className="relative flex-1">
          <img
            ref={imgRef}
            src={streamUrl}
            className="absolute top-0 left-0 w-full h-full"
            alt="CCTV Stream"
            onLoad={handleImageLoad}
          />

          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full"
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
          />
        </div>

        <div className="flex justify-between mt-4 space-x-2">
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-2 text-white bg-red-500 hover:bg-red-600 rounded"
          >
            Clear Lines
          </button>
          <div className="flex space-x-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-white bg-gray-500 hover:bg-gray-600 rounded"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 text-white bg-blue-500 hover:bg-blue-600 rounded"
            >
              Save
            </button>
          </div>
        </div>
      </div>

      {isLoading && <Loading />}

      {isInfoClick && <NoteLine setIsInfoClick={setIsInfoClick} />}
    </div>
  );
};

DrawLine.propTypes = {
  cctvName: PropTypes.string,
  isModifyClick: PropTypes.bool,
  setIsModifyClick: PropTypes.func,
};

export default DrawLine;
