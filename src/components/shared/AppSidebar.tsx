import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { GitBranch, Bot, Wallet, KeyRound, Bell, Search, LogOut, CircleUser, Settings2, SquarePen, MessageCircle, MoreHorizontal, Pencil, Trash2, X } from "lucide-react";
import { chatService, type Chat } from "@/services/chat.service";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth.service";
import ProvanceLogo from "@/components/shared/ProvanceLogo";
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { FormInput } from "@/components/ui/form-input";

const NAV = [
   { label: "Workflows", icon: GitBranch, to: "/app/workflows" },
   { label: "Agents", icon: Bot, to: "/app/agents" },
   { label: "Credentials", icon: KeyRound, to: "/app/credentials" },
];

function NavItem({ label, icon: Icon, to, active }: { label: string; icon: React.ElementType; to: string; active: boolean }) {
   return (
      <Link
         to={to}
         className={cn(
            "flex items-center w-full py-2 rounded-md transition-colors",
            active ? "bg-white/10 text-white" : "text-white/85 hover:bg-white/8 hover:text-white"
         )}
      >
         <span className="w-12 shrink-0 flex items-center justify-center">
            <Icon size={20} strokeWidth={1.5} />
         </span>
         <span className="text-[14px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pr-3">
            {label}
         </span>
      </Link>
   );
}

function ChatItem({ chat, active }: { chat: Chat; active: boolean }) {
   const queryClient = useQueryClient();
   const navigate = useNavigate();
   const [renameOpen, setRenameOpen] = useState(false);
   const [renameValue, setRenameValue] = useState(chat.title);

   const rename = useMutation({
      mutationFn: (title: string) => chatService.rename(chat.id, title),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chats"] }),
   });

   const remove = useMutation({
      mutationFn: () => chatService.remove(chat.id),
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: ["chats"] });
         if (active) navigate("/app/chat");
      },
   });

   return (
      <>
         <div className={cn("group/item flex items-center w-full rounded-md transition-colors", active ? "bg-white/10 text-white" : "text-white/85 hover:bg-white/8 hover:text-white")}>
            <Link to={`/app/chat/${chat.id}`} className="flex items-center flex-1 min-w-0 py-2">
               <span className="w-12 shrink-0 flex items-center justify-center">
                  <MessageCircle size={20} strokeWidth={1.5} />
               </span>
               <span className="text-[14px] font-medium whitespace-nowrap truncate max-w-[100px]">
                  {chat.title}
               </span>
            </Link>

            <DropdownMenu>
               <DropdownMenuTrigger asChild>
                  <button
                     className="mr-2 w-6 h-6 shrink-0 flex items-center justify-center rounded opacity-0 group-hover/item:opacity-100 hover:bg-white/10 transition-all cursor-pointer"
                     onClick={e => e.preventDefault()}
                  >
                     <MoreHorizontal size={14} strokeWidth={2} className="text-white/70" />
                  </button>
               </DropdownMenuTrigger>
               <DropdownMenuContent side="right" align="start" className="w-44 bg-[#1a1a1a] border border-white/10 p-1 shadow-2xl">
                  <DropdownMenuItem
                     onSelect={() => { setRenameValue(chat.title); setRenameOpen(true); }}
                     className="cursor-pointer px-3 py-2 text-[13px] text-white focus:text-white focus:bg-white/8 gap-3 [&_svg]:!size-[14px]"
                  >
                     <Pencil strokeWidth={1.5} />
                     Rename
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem
                     onSelect={() => remove.mutate()}
                     className="cursor-pointer px-3 py-2 text-[13px] text-red-400 focus:text-red-400 focus:bg-red-400/8 gap-3 [&_svg]:!size-[14px]"
                  >
                     <Trash2 strokeWidth={1.5} />
                     Delete
                  </DropdownMenuItem>
               </DropdownMenuContent>
            </DropdownMenu>
         </div>

         <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
            <DialogContent
               aria-describedby={undefined}
               className="bg-[#141414] border border-white/10 p-0 gap-0 flex flex-col sm:max-w-[420px] [&>button]:hidden"
            >
               <DialogTitle className="sr-only">Rename chat</DialogTitle>
               <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
                  <p className="text-[15px] font-semibold text-white font-manrope">Rename chat</p>
                  <button
                     onClick={() => setRenameOpen(false)}
                     className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                     <X size={14} strokeWidth={2} className="text-white/70" />
                  </button>
               </div>
               <div className="px-6 py-6">
                  <FormInput label="Chat name" value={renameValue} onChange={setRenameValue} placeholder="Enter a new name" />
               </div>
               <div className="px-6 py-4 border-t border-white/8 flex items-center justify-between">
                  <button
                     onClick={() => setRenameOpen(false)}
                     className="text-[13px] text-white/40 hover:text-white transition-colors cursor-pointer"
                  >
                     Cancel
                  </button>
                  <button
                     onClick={() => {
                        const trimmed = renameValue.trim();
                        if (trimmed && trimmed !== chat.title) rename.mutate(trimmed);
                        setRenameOpen(false);
                     }}
                     disabled={!renameValue.trim()}
                     className="flex items-center gap-2 bg-sand hover:bg-sand-light text-ink-dark text-[12px] font-bold px-6 py-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                     style={{ clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)' }}
                  >
                     Save
                  </button>
               </div>
            </DialogContent>
         </Dialog>
      </>
   );
}

export default function AppSidebar() {
   const { pathname } = useLocation();
   const navigate = useNavigate();
   const queryClient = useQueryClient();

   const { data: chats = [] } = useQuery({
      queryKey: ["chats"],
      queryFn: () => chatService.list(),
      staleTime: 30_000,
   });

   const { data: profile } = useQuery({
      queryKey: ["auth", "me"],
      queryFn: () => authService.me(),
      retry: false,
      staleTime: 1000 * 60 * 5,
   });

   async function handleLogout() {
      await authService.logout();
      queryClient.clear();
      navigate("/");
   }

   return (
      <aside className="group flex flex-col h-full bg-[#0f0f0f] border-r border-white/8 w-16 hover:w-56 transition-all duration-200 ease-in-out overflow-hidden shrink-0 z-40">

         {/* Logo */}
         <Link to="/app" className="flex items-center h-12 shrink-0 pl-[10px] group-hover:pl-4 transition-all duration-200">
            <ProvanceLogo className="text-white shrink-0" style={{ height: '22px', width: '44px' }} />
         </Link>


         <div className="h-px bg-white/8" />

         {/* Search */}
         <div className="px-2 pt-2 pb-1">
            <button className="flex items-center w-full py-2 rounded-md text-white/85 hover:bg-white/8 hover:text-white transition-colors cursor-pointer">
               <span className="w-12 shrink-0 flex items-center justify-center">
                  <Search size={20} strokeWidth={1.5} />
               </span>
               <span className="text-[14px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pr-3 flex items-center gap-2">
                  Search...
                  <kbd className="text-[10px] text-white/25 border border-white/10 rounded px-1 ml-auto">⌘K</kbd>
               </span>
            </button>
         </div>

         {/* New Chat */}
         <div className="px-2 pb-1">
            <Link
               to="/app/chat"
               className="flex items-center w-full py-2 rounded-md text-white/85 hover:bg-white/8 hover:text-white transition-colors"
            >
               <span className="w-12 shrink-0 flex items-center justify-center">
                  <SquarePen size={20} strokeWidth={1.5} />
               </span>
               <span className="text-[14px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pr-3">
                  New Chat
               </span>
            </Link>
         </div>


         {/* Nav */}
         <nav className="flex-1 flex flex-col gap-0.5 overflow-hidden px-2 pt-1 min-h-0">
            {NAV.map(({ label, icon, to }) => (
               <NavItem key={to} label={label} icon={icon} to={to} active={
                  to === "/app"
                     ? pathname === "/app" || pathname.startsWith("/app/workflows")
                     : pathname.startsWith(to)
               } />
            ))}

            {/* Chat history — only visible when expanded */}
            {chats.length > 0 && (
               <div className="flex-1 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-200 flex flex-col gap-0.5 overflow-y-auto min-h-0">
                  <div className="py-1.5 pl-3 shrink-0">
                     <span className="text-[11px] font-semibold uppercase tracking-widest text-white/30 whitespace-nowrap">
                        Recent
                     </span>
                  </div>
                  {chats.map(chat => (
                     <ChatItem key={chat.id} chat={chat} active={pathname === `/app/chat/${chat.id}`} />
                  ))}
               </div>
            )}
         </nav>

         {/* Bottom */}
         <div className="flex flex-col gap-0.5 px-2 pt-1 pb-2">
            <NavItem label="Wallet" icon={Wallet} to="/app/wallet" active={pathname === "/app/wallet"} />

            <button className="flex items-center w-full py-2 rounded-md text-white/85 hover:bg-white/8 hover:text-white transition-colors cursor-pointer">
               <span className="w-12 shrink-0 flex items-center justify-center">
                  <Bell size={20} strokeWidth={1.5} />
               </span>
               <span className="text-[14px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pr-3">
                  Notifications
               </span>
            </button>

            <div className="h-px bg-white/8 my-0.5" />

            {/* Profile */}
            <DropdownMenu>
               <DropdownMenuTrigger asChild>
                  <button className="flex items-center w-full py-1.5 rounded-md text-white/85 hover:bg-white/8 hover:text-white transition-colors cursor-pointer">
                     <span className="w-12 shrink-0 flex items-center justify-center">
                        <div className="size-8 rounded-full bg-white overflow-hidden flex items-center justify-center shrink-0">
                           {profile?.avatar_url ? (
                              <img src={profile.avatar_url} alt={profile.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                           ) : (
                              <span className="text-[#141414] text-xs font-semibold">
                                 {profile?.name?.charAt(0).toUpperCase() ?? "?"}
                              </span>
                           )}
                        </div>
                     </span>
                     <span className="text-[14px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pr-3 truncate">
                        {profile?.name ?? "Account"}
                     </span>
                  </button>
               </DropdownMenuTrigger>
               <DropdownMenuContent side="right" align="end" className="w-64 bg-[#141414] border border-white/10 p-1 shadow-2xl mb-2">
                  <div className="px-3 py-2.5">
                     <p className="text-[13px] font-semibold text-white leading-tight truncate">{profile?.name ?? "—"}</p>
                     {profile?.email && <p className="text-[11px] text-white/50 truncate mt-0.5">{profile.email}</p>}
                  </div>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem asChild className="cursor-pointer px-3 py-2 text-[13px] text-white focus:text-white focus:bg-white/8 gap-3 [&_svg]:!size-[18px]">
                     <Link to="/app/account"><CircleUser strokeWidth={1} />Account</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer px-3 py-2 text-[13px] text-white focus:text-white focus:bg-white/8 gap-3 [&_svg]:!size-[18px]">
                     <Link to="/app/settings"><Settings2 strokeWidth={1} />Settings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem onSelect={handleLogout} className="cursor-pointer px-3 py-2 text-[13px] text-white/60 focus:text-red-400 focus:bg-red-400/8 gap-3 [&_svg]:!size-[18px]">
                     <LogOut strokeWidth={1} />Sign out
                  </DropdownMenuItem>
               </DropdownMenuContent>
            </DropdownMenu>
         </div>
      </aside>
   );
}
