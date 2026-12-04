import { Link, Outlet, useLocation } from 'react-router'
import {
  Building2,
  ChevronsUpDown,
  ClipboardList,
  FileText,
  FolderOpen,
  House,
  LogOut,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { ROLE_LABELS } from '@/shared/lib/labels'
import { ModeToggle } from '@/shared/theme/ModeToggle'
import { Avatar, AvatarFallback } from '@/shared/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/shared/ui/sidebar'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  soon?: boolean
}

const MODULES: NavItem[] = [
  { to: '/inicio', label: 'Início', icon: House },
  { to: '/pautas', label: 'Pautas & Obras', icon: ClipboardList },
  { to: '/atas', label: 'Atas & Reuniões', icon: FileText, soon: true },
  { to: '/documentos', label: 'Documentos', icon: FolderOpen, soon: true },
]

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const { setOpenMobile } = useSidebar()
  return (
    <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
      <Link to={item.to} onClick={() => setOpenMobile(false)}>
        <item.icon />
        <span>{item.label}</span>
      </Link>
    </SidebarMenuButton>
  )
}

function UserMenu() {
  const { session, profile, units, signOut } = useAuth()
  const { setOpenMobile } = useSidebar()

  if (!session) return null

  const name = profile?.full_name || session.user.email || 'Morador'
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
          <Avatar className="size-8 rounded-lg">
            <AvatarFallback className="rounded-lg">{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">{name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {[units.join(', '), profile ? ROLE_LABELS[profile.role] : ''].filter(Boolean).join(' · ')}
            </span>
          </div>
          <ChevronsUpDown className="ml-auto size-4" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel className="truncate text-xs font-normal text-muted-foreground">
          {session.user.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/perfil" onClick={() => setOpenMobile(false)}>
            <UserRound />
            Meu perfil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  const { isAdmin } = useAuth()

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <Link to="/inicio">
                  <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                    <Building2 className="size-4" />
                  </div>
                  <div className="grid flex-1 text-left leading-tight">
                    <span className="truncate text-xs text-muted-foreground">Condomínio</span>
                    <span className="truncate font-semibold">Belize Class Club</span>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Módulos</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {MODULES.map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <NavLink item={item} active={pathname.startsWith(item.to)} />
                    {item.soon && <SidebarMenuBadge className="text-[10px] font-normal">Em breve</SidebarMenuBadge>}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {isAdmin && (
            <SidebarGroup>
              <SidebarGroupLabel>Administração</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <NavLink
                      item={{ to: '/admin/moradores', label: 'Gestão de Moradores', icon: Users }}
                      active={pathname.startsWith('/admin/moradores')}
                    />
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}
        </SidebarContent>

        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <UserMenu />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
          <SidebarTrigger />
          <span className="text-sm font-medium md:hidden">Belize Class Club</span>
          <div className="ml-auto">
            <ModeToggle />
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-6 p-4 md:p-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
