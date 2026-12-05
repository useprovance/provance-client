import { Outlet } from "react-router";
import AppSidebar from "@/components/shared/AppSidebar";
import NavigationProgress from "@/components/shared/NavigationProgress";

export default function AppLayout() {
   return (
      <div className="flex h-screen bg-[#0f0f0f] overflow-hidden">
         <NavigationProgress />
         <AppSidebar />
         <main
            className="flex-1 overflow-hidden flex flex-col min-w-0 relative"
            style={{
               background: "linear-gradient(to bottom, rgba(217,94,40,0.22) 0%, rgba(217,94,40,0.07) 30%, #0f0f0f 60%)",
            }}
         >
            <div
               className="absolute inset-0 pointer-events-none opacity-25 z-0"
               style={{ backgroundImage: "url('/images/noise.png')" }}
            />
            <div className="relative flex flex-col flex-1 overflow-hidden min-h-0 z-10">
               <Outlet />
            </div>
         </main>
      </div>
   );
}
