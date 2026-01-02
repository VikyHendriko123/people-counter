import React from "react";
import PropTypes from "prop-types";
import { TimePicker } from "@asphalt-react/time-picker";

/**
 * @typedef {object} DateTimePickerProps
 * @property {string} [label] - Label for the time picker
 * @property {Date[]} [value] - Current time value
 * @property {any} [onChange] - Callback function when time changes
 */

/**
 * @param {DateTimePickerProps} props - Component props
 * @returns {React.JSX.Element} The DateTimePicker component
 */
const DateTimePicker = ({ label = "", value = [], onChange = () => {} }) => {
  return (
    <div className="w-full">
      <label className="block mb-1 font-sans text-sm">{label}</label>
      <TimePicker
        value={value}
        onChange={onChange}
        minuteStep={10}
        form="hh:mm"
        meridiem={false}
        stretch
        placeholder="13:00"
        onError={() => false}
        inputMode="numeric"
        className="w-full border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
      />
    </div>
  );
};

DateTimePicker.propTypes = {
  label: PropTypes.string,
  value: PropTypes.arrayOf(PropTypes.instanceOf(Date)),
  onChange: PropTypes.func,
};

export default DateTimePicker;
