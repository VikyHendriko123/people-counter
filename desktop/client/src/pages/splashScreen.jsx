import { assets } from "@/assets/assets";

const SplashScreen = () => {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-white text-gray-800 px-6">
      <div className="animate-fadeInUp flex flex-col items-center space-y-4">
        <img
          src={assets.logo_icon}
          alt="Logo"
          className="w-24 h-24 md:w-32 md:h-32 object-contain"
        />
        <h1 className="text-xl md:text-2xl font-semibold text-center">
          AI-powered visitor counting
          <br className="hidden md:block" /> for smarter spaces.
        </h1>
        <div className="loader mt-6"></div>
      </div>
    </div>
  );
};

export default SplashScreen;
