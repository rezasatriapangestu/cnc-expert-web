import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, FileText, Settings, Menu, Database, Brain } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../lib/utils';

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const location = useLocation();

    return (
        <div className="flex h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden">
            {/* Sidebar */}
            <aside
                className={cn(
                    "bg-white border-r border-gray-200 transition-all duration-300 ease-in-out flex flex-col shadow-sm z-10",
                    sidebarOpen ? "w-64" : "w-20"
                )}
            >
                <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100">
                    {sidebarOpen && <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">CNC Expert</span>}
                    <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                        <Menu size={20} />
                    </button>
                </div>

                <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                    {/* Dashboard */}
                    <Link to="/" className={cn("flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group", location.pathname === '/' ? "bg-blue-50 text-blue-600 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900")}>
                        <LayoutDashboard size={20} className={cn("transition-colors", location.pathname === '/' ? "text-blue-600" : "text-gray-400 group-hover:text-gray-600")} />
                        {sidebarOpen && <span className="font-medium">Dashboard</span>}
                    </Link>



                    {/* Data Entry Tree */}
                    <div className="space-y-1">
                        <button
                            onClick={() => setSidebarOpen(true)} // Auto open sidebar if closed
                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors group cursor-default"
                        >
                            <div className="flex items-center gap-3">
                                <FileText size={20} className="text-gray-400 group-hover:text-gray-600" />
                                {sidebarOpen && <span className="font-medium">Data Entry</span>}
                            </div>
                        </button>

                        {/* Sub Items */}
                        {sidebarOpen && (
                            <div className="pl-11 space-y-1">
                                <Link to="/data-entry" className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors", location.pathname === '/data-entry' ? "text-blue-600 bg-blue-50 font-medium" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50")}>
                                    <FileText size={14} />
                                    NC Sheet Entry
                                </Link>
                                <Link to="/expert-analysis" className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors", location.pathname.startsWith('/expert-analysis') ? "text-purple-600 bg-purple-50 font-medium" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50")}>
                                    <Brain size={14} />
                                    Expert Analysis
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Master Data Tree */}
                    <div className="space-y-1">
                        <button
                            onClick={() => setSidebarOpen(true)} // Auto open sidebar if closed
                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors group cursor-default"
                        >
                            <div className="flex items-center gap-3">
                                <Database size={20} className="text-gray-400 group-hover:text-gray-600" />
                                {sidebarOpen && <span className="font-medium">Master Data</span>}
                            </div>
                        </button>

                        {/* Sub Items */}
                        {sidebarOpen && (
                            <div className="pl-11 space-y-1">
                                <Link to="/master/machines" className={cn("block px-3 py-2 rounded-lg text-sm transition-colors", location.pathname === '/master/machines' ? "text-blue-600 bg-blue-50 font-medium" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50")}>
                                    Machines
                                </Link>
                                <Link to="/master/programs" className={cn("block px-3 py-2 rounded-lg text-sm transition-colors", location.pathname === '/master/programs' ? "text-blue-600 bg-blue-50 font-medium" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50")}>
                                    Programs
                                </Link>
                                <Link to="/master/categories" className={cn("block px-3 py-2 rounded-lg text-sm transition-colors", location.pathname === '/master/categories' ? "text-blue-600 bg-blue-50 font-medium" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50")}>
                                    Categories
                                </Link>
                                <Link to="/master/problems" className={cn("block px-3 py-2 rounded-lg text-sm transition-colors", location.pathname === '/master/problems' ? "text-blue-600 bg-blue-50 font-medium" : "text-gray-500 hover:text-gray-900 hover:bg-gray-50")}>
                                    Problems
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Settings */}
                    <Link to="/settings" className={cn("flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group", location.pathname === '/settings' ? "bg-blue-50 text-blue-600 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900")}>
                        <Settings size={20} className={cn("transition-colors", location.pathname === '/settings' ? "text-blue-600" : "text-gray-400 group-hover:text-gray-600")} />
                        {sidebarOpen && <span className="font-medium">Settings</span>}
                    </Link>
                </nav>

                <div className="p-4 border-t border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm">
                            OP
                        </div>
                        {sidebarOpen && (
                            <div className="flex flex-col">
                                <span className="text-sm font-medium text-gray-900">Operator</span>
                                <span className="text-xs text-gray-500">Engineering</span>
                            </div>
                        )}
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto relative">
                <div className="max-w-7xl mx-auto p-6 lg:p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}
