import { ROLES } from "@mofhr/contracts"
import { Bell, Settings } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { currentRole } from "@/shared/lib/api"
import { Avatar } from "@/shared/ui/avatar"
import { NavLinks } from "./nav-links"
import { RoleSwitcher } from "./role-switcher"

/** The white top bar of the team's Figma: seal and name, horizontal menu, then the person signed in. */
export async function TopBar() {
  const role = await currentRole()
  const info = ROLES.find((r) => r.key === role)!
  return (
    <header className="bg-surface border-line sticky top-0 z-30 border-b print:hidden">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-stretch gap-4 px-4 lg:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <Image src="/brand/mof-seal.png" alt="ตรากระทรวงการคลัง" width={40} height={40} priority />
          <span className="hidden sm:block">
            <span className="text-primary block text-[15px] leading-[1.3] font-bold">MOF-HR</span>
            <span className="text-muted block text-xs">สำนักงานปลัดกระทรวงการคลัง</span>
          </span>
        </Link>
        <NavLinks />
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-muted hidden items-center gap-3 xl:flex" aria-hidden>
            <Settings className="size-5" />
            <span className="relative">
              <Bell className="size-5" />
              <span className="bg-danger-dot absolute -top-0.5 -right-0.5 size-2 rounded-full" />
            </span>
          </span>
          <span className="border-line flex items-center gap-2.5 xl:border-l xl:pl-3">
            <Avatar name={info.persona} src={info.avatar} className="size-10" />
            <span>
              <span className="block text-[13px] leading-[1.35] font-semibold">{info.persona}</span>
              <RoleSwitcher role={role} />
            </span>
          </span>
        </div>
      </div>
    </header>
  )
}
