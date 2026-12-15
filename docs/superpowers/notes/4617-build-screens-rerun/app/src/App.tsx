import { useState, type FormEvent } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

// Each notification setting applies the moment it is flipped (switch-row's contract), so none of
// them is part of the profile form or its Save button. See REPORT.md, owner question 1.
const NOTIFICATIONS = [
  { id: "notify-security", label: "Security alerts", defaultChecked: true },
  { id: "notify-activity", label: "Account activity", defaultChecked: true },
  { id: "notify-news", label: "Product news", defaultChecked: false },
]

export default function App() {
  const [name, setName] = useState("Jordan Lee")
  const [email, setEmail] = useState("jordan.lee@example.com")

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <main className="p3-page">
      <header className="p3-page-header">
        <h1 className="p3-page-title">Account settings</h1>
        <p className="p3-secondary-text">Manage your profile, notifications and account.</p>
      </header>

      <section className="p3-section" aria-labelledby="profile-title">
        <h2 id="profile-title" className="p3-section-title">Profile</h2>
        <form className="p3-form" onSubmit={saveProfile}>
          <div className="p3-text-field">
            <Label htmlFor="profile-name">Full name</Label>
            <Input
              id="profile-name"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="p3-text-field">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit" variant="neutral" size="md">
            Save
          </Button>
        </form>
      </section>

      <section className="p3-section" aria-labelledby="notifications-title">
        <div className="p3-section-heading">
          <h2 id="notifications-title" className="p3-section-title">Notifications</h2>
          <p className="p3-secondary-text">Changes apply right away.</p>
        </div>
        <div className="p3-switch-list">
          {NOTIFICATIONS.map((item) => (
            <label key={item.id} className="p3-switch-row" htmlFor={item.id}>
              <span className="p3-switch-row-label">{item.label}</span>
              <Switch id={item.id} defaultChecked={item.defaultChecked} />
            </label>
          ))}
        </div>
      </section>

      <section className="p3-section" aria-labelledby="delete-title">
        <div className="p3-section-heading">
          <h2 id="delete-title" className="p3-section-title">Delete account</h2>
          <p className="p3-secondary-text">
            This permanently deletes your profile and settings. You can't undo it.
          </p>
        </div>
        <div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive-filled" size="md">
                Delete account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes your profile, settings and notification preferences.
                  You can't undo it.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel variant="neutral-outline" size="md">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction variant="destructive-filled" size="md">
                  Delete account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>
    </main>
  )
}
