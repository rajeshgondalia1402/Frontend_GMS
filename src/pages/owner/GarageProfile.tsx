import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import {
  Wrench,
  Camera,
  Trash2,
  CalendarDays,
  Clock,
  Mail,
  MapPin,
  Phone,
  Receipt,
  Store,
  User,
} from 'lucide-react'
import { PageHeader } from '@/components/common'
import { InstallAppCard } from '@/components/pwa/InstallApp'
import { Button, Input, Textarea, Card, ErrorState, Skeleton, useToast } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { authService } from '@/services/authService'
import { ApiError } from '@/services/httpClient'
import { getInitial } from '@/lib/utils'
import type { ProfileUser, UpdateProfilePayload } from '@/types/auth'

/** The fields the form edits; the mobile number is shown but never sent. */
const EDITABLE_FIELDS = [
  'garageName',
  'ownerName',
  'city',
  'email',
  'address',
  'gstNo',
  'workingDays',
  'workingHours',
] as const

type EditableField = (typeof EDITABLE_FIELDS)[number]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** A GSTIN: 2-digit state, PAN, entity number, Z, checksum. */
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

/** What the API accepts for a logo; the picture is shrunk to fit well under it. */
const LOGO_MAX_LENGTH = 90000
const LOGO_SIZE = 256
const LOGO_MAX_FILE_BYTES = 2 * 1024 * 1024

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('unreadable'))
    }
    image.src = url
  })
}

/**
 * The picked picture as a small data URL: at most 256px on its longer side.
 * PNG keeps its transparency when it fits; otherwise it becomes a JPEG on
 * white, which is always small enough.
 */
async function shrinkLogo(file: File): Promise<string> {
  const image = await loadImage(file)
  const scale = Math.min(1, LOGO_SIZE / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no canvas')

  context.drawImage(image, 0, 0, width, height)
  if (file.type === 'image/png') {
    const png = canvas.toDataURL('image/png')
    if (png.length <= LOGO_MAX_LENGTH) return png
  }

  context.globalCompositeOperation = 'destination-over'
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  for (const quality of [0.85, 0.7, 0.5]) {
    const jpeg = canvas.toDataURL('image/jpeg', quality)
    if (jpeg.length <= LOGO_MAX_LENGTH) return jpeg
  }
  throw new Error('too large')
}

/** The form as the API wants it: trimmed, blanks sent as `null` to clear. */
function toPayload(values: ProfileValues): UpdateProfilePayload {
  const text = (value: string) => value.trim()
  const optional = (value: string) => value.trim() || null
  return {
    garageName: text(values.garageName),
    ownerName: text(values.ownerName),
    city: text(values.city),
    workingDays: text(values.workingDays),
    workingHours: text(values.workingHours),
    email: optional(values.email),
    address: optional(values.address),
    gstNo: optional(values.gstNo)?.toUpperCase() ?? null,
  }
}

interface ProfileValues {
  garageName: string
  ownerName: string
  mobileNumber: string
  email: string
  city: string
  address: string
  gstNo: string
  workingDays: string
  workingHours: string
}

const EMPTY: ProfileValues = {
  garageName: '',
  ownerName: '',
  mobileNumber: '',
  email: '',
  city: '',
  address: '',
  gstNo: '',
  workingDays: '',
  workingHours: '',
}

/** `GET /auth/me` returns `null` for fields the owner has not filled in yet. */
function toFormValues(user: ProfileUser): ProfileValues {
  return {
    garageName: user.garageName ?? '',
    ownerName: user.ownerName ?? '',
    mobileNumber: user.mobileNumber ?? '',
    email: user.email ?? '',
    city: user.city ?? '',
    address: user.address ?? '',
    gstNo: user.gstNo ?? '',
    workingDays: user.workingDays ?? '',
    workingHours: user.workingHours ?? '',
  }
}

function ProfileSkeleton() {
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-start">
        <Card className="lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="mb-2 h-3 w-24" />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="mb-2 h-3 w-24" />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

export function GarageProfile() {
  const { toast } = useToast()
  const { user: sessionUser, syncProfile } = useAuth()

  const [logo, setLogo] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  // A new picture, or `null` to remove it; `undefined` while the logo is untouched.
  const [logoChange, setLogoChange] = useState<string | null | undefined>(undefined)
  const [logoError, setLogoError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    reset,
    setError: setFieldError,
    formState: { errors },
  } = useForm<ProfileValues>({
    // Seed from the login session so the fields are never blank while /me loads.
    defaultValues: sessionUser ? toFormValues(sessionUser) : EMPTY,
  })

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const { user, subscription, access } = await authService.getProfile()
      reset(toFormValues(user))
      setLogo(user.logo ?? null)
      setLogoChange(undefined)
      // Keep the topbar, dashboard and subscription pill on the same data.
      syncProfile(user, subscription, access)
    } catch (err) {
      // A 401 already triggers a global sign-out; anything else is shown here.
      setError(err instanceof ApiError ? err.message : 'Could not load your profile.')
    } finally {
      setLoading(false)
    }
  }, [reset, syncProfile])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const pickLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Cleared so picking the same file again still fires a change.
    event.target.value = ''
    if (!file) return

    setLogoError(null)
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setLogoError('Please choose a PNG, JPG or WebP image.')
      return
    }
    if (file.size > LOGO_MAX_FILE_BYTES) {
      setLogoError('The image is larger than 2MB. Please choose a smaller one.')
      return
    }
    try {
      setLogoChange(await shrinkLogo(file))
    } catch {
      setLogoError('Could not read this image. Please try another one.')
    }
  }

  const removeLogo = () => {
    setLogoError(null)
    setLogoChange(null)
  }

  const onSubmit = async (values: ProfileValues) => {
    setSaving(true)
    try {
      const payload = toPayload(values)
      if (logoChange !== undefined) payload.logo = logoChange

      const { user, subscription, access } = await authService.updateProfile(payload)
      reset(toFormValues(user))
      setLogo(user.logo ?? null)
      setLogoChange(undefined)
      // The topbar and every screen that shows the garage name see it at once.
      syncProfile(user, subscription, access)
      toast('Profile saved', 'success')
    } catch (err) {
      if (err instanceof ApiError) {
        for (const { field, message } of err.fieldErrors) {
          if ((EDITABLE_FIELDS as readonly string[]).includes(field)) {
            setFieldError(field as EditableField, { type: 'server', message })
          } else if (field === 'logo') {
            setLogoError(message)
          }
        }
        toast(err.message, 'error')
      } else {
        toast('Could not save your profile. Please try again.', 'error')
      }
    } finally {
      setSaving(false)
    }
  }

  const shownLogo = logoChange === undefined ? logo : logoChange

  return (
    <div>
      <PageHeader title="Garage Profile" subtitle="Your garage details" />

      {/* Install entry point inside the app (hidden once installed). */}
      <InstallAppCard className="mb-4" />

      {loading ? (
        <ProfileSkeleton />
      ) : error ? (
        <ErrorState title="Could not load your profile" description={error} onRetry={() => void loadProfile()} />
      ) : (
        // Full width: the fields spread across the container rather than
        // stacking down the left half and pushing the page into a scroll.
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Logo */}
          <Card>
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-primary-600 text-white">
                  {shownLogo ? (
                    <img src={shownLogo} alt="Garage logo" className="h-full w-full bg-white object-contain" />
                  ) : sessionUser?.garageName ? (
                    <span className="text-2xl font-bold">{getInitial(sessionUser.garageName)}</span>
                  ) : (
                    <Wrench className="h-7 w-7" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:text-slate-700"
                  aria-label="Change logo"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => void pickLogo(event)}
                />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">Garage Logo</p>
                <p className="text-sm text-slate-500">PNG or JPG, up to 2MB</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="font-medium text-primary-600 hover:text-primary-700"
                  >
                    {shownLogo ? 'Change logo' : 'Upload logo'}
                  </button>
                  {shownLogo && (
                    <button
                      type="button"
                      onClick={removeLogo}
                      className="inline-flex items-center gap-1 font-medium text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                  {logoChange !== undefined && (
                    <span className="text-xs text-amber-600">Not saved yet — tap Save Changes</span>
                  )}
                </div>
                {logoError && <p className="mt-1 text-sm text-red-600">{logoError}</p>}
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-start">
            <Card className="lg:col-span-2">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                <div className="md:col-span-2 xl:col-span-1">
                  <Input
                    label="Garage Name *"
                    leftIcon={<Store className="h-4 w-4" />}
                    error={errors.garageName?.message}
                    {...register('garageName', {
                    required: 'Garage name is required',
                    validate: (v) => v.trim().length > 0 || 'Garage name is required',
                    maxLength: { value: 150, message: 'Garage name must be at most 150 characters' },
                  })}
                  />
                </div>
                <Input
                  label="Owner Name *"
                  leftIcon={<User className="h-4 w-4" />}
                  error={errors.ownerName?.message}
                  {...register('ownerName', {
                    required: 'Owner name is required',
                    validate: (v) => v.trim().length > 0 || 'Owner name is required',
                    maxLength: { value: 100, message: 'Owner name must be at most 100 characters' },
                  })}
                />
                <Input
                  label="Mobile Number"
                  type="tel"
                  inputMode="numeric"
                  readOnly
                  leftIcon={<Phone className="h-4 w-4" />}
                  hint="Used to sign in — cannot be changed here."
                  className="bg-slate-50 text-slate-600"
                  {...register('mobileNumber')}
                />
                <Input
                  label="Email"
                  type="email"
                  leftIcon={<Mail className="h-4 w-4" />}
                  error={errors.email?.message}
                  {...register('email', {
                    validate: (v) => !v.trim() || EMAIL_PATTERN.test(v.trim()) || 'Enter a valid email address',
                    maxLength: { value: 150, message: 'Email must be at most 150 characters' },
                  })}
                />
                <Input
                  label="City *"
                  leftIcon={<MapPin className="h-4 w-4" />}
                  error={errors.city?.message}
                  {...register('city', {
                    required: 'City is required',
                    validate: (v) => v.trim().length > 0 || 'City is required',
                    maxLength: { value: 100, message: 'City must be at most 100 characters' },
                  })}
                />
                <Input
                  label="GST Number"
                  leftIcon={<Receipt className="h-4 w-4" />}
                  placeholder="e.g. 24ABCDE1234F1Z5"
                  className="uppercase"
                  maxLength={15}
                  error={errors.gstNo?.message}
                  {...register('gstNo', {
                    validate: (v) =>
                      !v.trim() ||
                      GSTIN_PATTERN.test(v.trim().toUpperCase()) ||
                      'Enter a valid 15 character GST number',
                  })}
                />
                <div className="md:col-span-2 xl:col-span-3">
                  <Textarea
                    label="Address"
                    rows={2}
                    leftIcon={<MapPin className="h-4 w-4" />}
                    error={errors.address?.message}
                    {...register('address', {
                      maxLength: { value: 255, message: 'Address must be at most 255 characters' },
                    })}
                  />
                </div>
              </div>
            </Card>

            <Card>
              <h2 className="mb-3 text-sm font-semibold text-slate-700">Working Hours</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1">
                <Input
                  label="Working Days *"
                  placeholder="e.g. Mon - Sat"
                  leftIcon={<CalendarDays className="h-4 w-4" />}
                  error={errors.workingDays?.message}
                  {...register('workingDays', {
                    required: 'Working days is required',
                    validate: (v) => v.trim().length > 0 || 'Working days is required',
                    maxLength: { value: 50, message: 'Working days must be at most 50 characters' },
                  })}
                />
                <Input
                  label="Hours *"
                  placeholder="e.g. 9:00 AM - 9:00 PM"
                  leftIcon={<Clock className="h-4 w-4" />}
                  error={errors.workingHours?.message}
                  {...register('workingHours', {
                    required: 'Working hours is required',
                    validate: (v) => v.trim().length > 0 || 'Working hours is required',
                    maxLength: { value: 50, message: 'Working hours must be at most 50 characters' },
                  })}
                />
              </div>
            </Card>
          </div>

          <div className="flex gap-3 sm:justify-end">
            <Button type="submit" fullWidth className="sm:w-auto sm:flex-none" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
