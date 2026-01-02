import loadingAnimation from "../assets/loadingAnimation.json";
import Lottie from "lottie-react";

const Loading = () => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
      <div className="p-18 bg-transparent">
        <Lottie animationData={loadingAnimation} loop={true} className="w-36 h-36"/>
      </div>
    </div>
  )
}

export default Loading
