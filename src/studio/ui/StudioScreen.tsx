import { useEffect, useRef, useState } from 'react'
import {
  studioSharePath,
  type AdCopy,
  type BrandDraft,
  type BrandInput,
  type BrandProfile,
  type SharePayload,
  type ShareRoute,
  type StudioDirection,
  type StudioScreenProps,
  type TeamEdit,
  type TraitKey,
} from '../contract.ts'
import { AdEditorStage } from './AdEditorStage.tsx'
import { BrandIntakeStage, type IntakeMode } from './BrandIntakeStage.tsx'
import { MutationStage } from './MutationStage.tsx'
import { ComparisonView, ShareLoadState, TeamInviteView, type ResolvedShareState } from './ShareFlowViews.tsx'
import { StudioHeader, type StudioStep } from './StudioHeader.tsx'
import { friendlyErrorMessage, isAbortError } from './studioModel.ts'
import './studio.css'

export default function StudioScreen({
  api,
  referralUrl,
  shareRoute,
  onJammieClick,
  createBrandHref,
}: StudioScreenProps) {
  const shellRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const hasNavigatedRef = useRef(false)

  // Intake state
  const [intakeMode, setIntakeMode] = useState<IntakeMode>('url')
  const [urlValue, setUrlValue] = useState('')
  const [nameValue, setNameValue] = useState('')
  const [offerValue, setOfferValue] = useState('')
  const [intakeLoading, setIntakeLoading] = useState(false)
  const [intakeError, setIntakeError] = useState('')
  const [intakeErrorCode, setIntakeErrorCode] = useState<string | null>(null)

  // Creator flow state
  const [creatorStep, setCreatorStep] = useState<'intake' | 'mutate' | 'editor'>('intake')
  const [brand, setBrand] = useState<BrandProfile | null>(null)
  const [mutateDirection, setMutateDirection] = useState<StudioDirection | null>(null)
  const [mutateLoading, setMutateLoading] = useState(false)
  const [mutateError, setMutateError] = useState('')

  // Editor & team invite state
  const [draft, setDraft] = useState<BrandDraft | null>(null)
  const [editedAd, setEditedAd] = useState<AdCopy>({ headline: '', body: '', cta: '' })
  const [switchingDirection, setSwitchingDirection] = useState<StudioDirection | null>(null)
  const [sharingBusy, setSharingBusy] = useState(false)
  const [shareError, setShareError] = useState('')
  const [sharePath, setSharePath] = useState<string | null>(null)

  // Shared route state (/team/:token or /compare/:token)
  const [overrideShare, setOverrideShare] = useState<ResolvedShareState | null>(null)
  const [routeShare, setRouteShare] = useState<ResolvedShareState | null>(null)
  const [dismissedRouteKey, setDismissedRouteKey] = useState<string | null>(null)
  const [teamSubmitting, setTeamSubmitting] = useState(false)
  const [teamError, setTeamError] = useState('')

  const routeKey = shareRoute ? `${shareRoute.kind}:${shareRoute.token}` : null
  const isRouteActive = Boolean(shareRoute && routeKey !== dismissedRouteKey)

  useEffect(() => {
    setOverrideShare(null)
    setTeamError('')
    if (!shareRoute) {
      setRouteShare(null)
      return
    }
    const controller = new AbortController()
    setRouteShare({ status: 'loading' })
    api
      .getShare(shareRoute, controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) return
        setRouteShare({ status: 'ready', payload, path: studioSharePath(shareRoute) })
      })
      .catch((err) => {
        if (controller.signal.aborted || isAbortError(err)) return
        const friendly = friendlyErrorMessage(err, 'Could not load this shared creative.')
        setRouteShare({ status: 'error', message: friendly.message })
      })

    return () => controller.abort()
  }, [api, shareRoute?.kind, shareRoute?.token])

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  const activeShareState: ResolvedShareState | null = overrideShare ?? (isRouteActive ? routeShare : null)

  let activeStep: StudioStep = creatorStep
  if (activeShareState) {
    if (activeShareState.status === 'ready' && activeShareState.payload.kind === 'comparison') {
      activeStep = 'compare'
    } else {
      activeStep = 'team'
    }
  }

  useEffect(() => {
    if (!hasNavigatedRef.current) {
      hasNavigatedRef.current = true
      return
    }
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
    shellRef.current?.querySelector<HTMLElement>('[data-stage-title]')?.focus({ preventScroll: true })
  }, [activeStep])

  function startAbortableRequest(): AbortController {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    return controller
  }

  function cancelPending() {
    abortRef.current?.abort()
    abortRef.current = null
    setIntakeLoading(false)
    setMutateLoading(false)
    setSwitchingDirection(null)
  }

  async function handleReadBrand(input: BrandInput) {
    const controller = startAbortableRequest()
    setIntakeLoading(true)
    setIntakeError('')
    setIntakeErrorCode(null)
    try {
      const profile = await api.readBrand(input, controller.signal)
      if (controller.signal.aborted) return
      setBrand(profile)
      setMutateError('')
      setCreatorStep('mutate')
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) return
      const friendly = friendlyErrorMessage(err, 'Unable to read that brand right now.')
      setIntakeError(friendly.message)
      setIntakeErrorCode(friendly.code)
    } finally {
      if (!controller.signal.aborted) setIntakeLoading(false)
    }
  }

  function handleEditTrait(key: TraitKey, value: string) {
    setBrand((current) => {
      if (!current) return current
      const exists = current.traits.some((trait) => trait.key === key)
      const traits = exists
        ? current.traits.map((trait) =>
            trait.key === key ? { ...trait, value, basis: 'user' as const } : trait,
          )
        : [...current.traits, { key, value, basis: 'user' as const }]
      return { ...current, traits }
    })
  }

  async function handleSelectDirection(direction: StudioDirection) {
    if (!brand) return
    const controller = startAbortableRequest()
    setMutateDirection(direction)
    setMutateLoading(true)
    setMutateError('')
    try {
      const nextDraft = await api.createDraft(brand, direction, controller.signal)
      if (controller.signal.aborted) return
      setDraft(nextDraft)
      setEditedAd({ ...nextDraft.ad })
      setSharePath(null)
      setShareError('')
      setCreatorStep('editor')
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) return
      const friendly = friendlyErrorMessage(err, 'Could not build an ad draft. Try again.')
      setMutateError(friendly.message)
    } finally {
      if (!controller.signal.aborted) {
        setMutateLoading(false)
        setMutateDirection(null)
      }
    }
  }

  async function handleSwitchDirection(direction: StudioDirection) {
    if (!draft) return
    const controller = startAbortableRequest()
    setSwitchingDirection(direction)
    setShareError('')
    try {
      const nextDraft = await api.createDraft(draft.brand, direction, controller.signal)
      if (controller.signal.aborted) return
      setDraft(nextDraft)
      setEditedAd({ ...nextDraft.ad })
      setSharePath(null)
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) return
      const friendly = friendlyErrorMessage(err, 'Could not switch mutation direction.')
      setShareError(friendly.message)
    } finally {
      if (!controller.signal.aborted) setSwitchingDirection(null)
    }
  }

  async function handleCreateTeamShare(payload: SharePayload) {
    const controller = startAbortableRequest()
    setSharingBusy(true)
    setShareError('')
    try {
      const { path } = await api.createShare(payload, controller.signal)
      if (controller.signal.aborted) return
      setSharePath(path)
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) return
      const friendly = friendlyErrorMessage(err, 'Could not create a team invite link.')
      setShareError(friendly.message)
    } finally {
      if (!controller.signal.aborted) setSharingBusy(false)
    }
  }

  function handleOpenLocalShare(route: ShareRoute, payload: SharePayload) {
    setTeamError('')
    setOverrideShare({ status: 'ready', payload, path: studioSharePath(route) })
  }

  async function handleTeamSubmit(edit: TeamEdit) {
    if (activeShareState?.status !== 'ready' || activeShareState.payload.kind !== 'team') return
    const controller = startAbortableRequest()
    const comparisonPayload: SharePayload = {
      kind: 'comparison',
      creative: activeShareState.payload.creative,
      edit,
    }
    setTeamSubmitting(true)
    setTeamError('')
    try {
      const { path } = await api.createShare(comparisonPayload, controller.signal)
      if (controller.signal.aborted) return
      setOverrideShare({ status: 'ready', payload: comparisonPayload, path })
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) return
      const friendly = friendlyErrorMessage(err, 'Could not save your team edit.')
      setTeamError(friendly.message)
    } finally {
      if (!controller.signal.aborted) setTeamSubmitting(false)
    }
  }

  function handleStartOwnBrand() {
    abortRef.current?.abort()
    setOverrideShare(null)
    if (routeKey) setDismissedRouteKey(routeKey)
    setCreatorStep('intake')
    setIntakeError('')
    setIntakeErrorCode(null)
    setMutateError('')
    setShareError('')
    setTeamError('')
  }

  return (
    <div ref={shellRef} className="st-root">
      <div className="st-shell">
        <StudioHeader step={activeStep} />
        <main id="studio-main" className="st-main">
          {activeShareState ? (
            activeShareState.status === 'ready' ? (
              activeShareState.payload.kind === 'team' ? (
                <TeamInviteView
                  creative={activeShareState.payload.creative}
                  referralUrl={referralUrl}
                  createBrandHref={createBrandHref}
                  submitting={teamSubmitting}
                  error={teamError}
                  onSubmitEdit={handleTeamSubmit}
                  onJammieClick={onJammieClick}
                  onStartOwn={handleStartOwnBrand}
                />
              ) : (
                <ComparisonView
                  creative={activeShareState.payload.creative}
                  edit={activeShareState.payload.edit}
                  sharePath={activeShareState.path}
                  referralUrl={referralUrl}
                  createBrandHref={createBrandHref}
                  onJammieClick={onJammieClick}
                  onStartOwn={handleStartOwnBrand}
                />
              )
            ) : (
              <ShareLoadState
                loading={activeShareState.status === 'loading'}
                error={activeShareState.status === 'error' ? activeShareState.message : ''}
                createBrandHref={createBrandHref}
                onStartOwn={handleStartOwnBrand}
              />
            )
          ) : creatorStep === 'intake' ? (
            <BrandIntakeStage
              mode={intakeMode}
              urlValue={urlValue}
              nameValue={nameValue}
              offerValue={offerValue}
              loading={intakeLoading}
              error={intakeError}
              errorCode={intakeErrorCode}
              onModeChange={(next) => {
                setIntakeMode(next)
                setIntakeError('')
                setIntakeErrorCode(null)
              }}
              onUrlChange={setUrlValue}
              onNameChange={setNameValue}
              onOfferChange={setOfferValue}
              onSubmit={(input) => void handleReadBrand(input)}
              onCancel={cancelPending}
            />
          ) : creatorStep === 'mutate' && brand ? (
            <MutationStage
              brand={brand}
              activeDirection={mutateDirection}
              loading={mutateLoading}
              error={mutateError}
              onEditTrait={handleEditTrait}
              onSelectDirection={(dir) => void handleSelectDirection(dir)}
              onCancel={cancelPending}
              onBack={() => {
                setMutateError('')
                setCreatorStep('intake')
              }}
            />
          ) : creatorStep === 'editor' && draft ? (
            <AdEditorStage
              draft={draft}
              editedAd={editedAd}
              referralUrl={referralUrl}
              sharingBusy={sharingBusy}
              shareError={shareError}
              sharePath={sharePath}
              switchingDirection={switchingDirection}
              onAdChange={setEditedAd}
              onResetAd={() => setEditedAd({ ...draft.ad })}
              onSwitchDirection={(dir) => void handleSwitchDirection(dir)}
              onCreateTeamShare={handleCreateTeamShare}
              onOpenLocalShare={handleOpenLocalShare}
              onJammieClick={onJammieClick}
              onBack={() => {
                setShareError('')
                setCreatorStep('mutate')
              }}
            />
          ) : (
            <BrandIntakeStage
              mode={intakeMode}
              urlValue={urlValue}
              nameValue={nameValue}
              offerValue={offerValue}
              loading={intakeLoading}
              error={intakeError}
              errorCode={intakeErrorCode}
              onModeChange={setIntakeMode}
              onUrlChange={setUrlValue}
              onNameChange={setNameValue}
              onOfferChange={setOfferValue}
              onSubmit={(input) => void handleReadBrand(input)}
              onCancel={cancelPending}
            />
          )}
        </main>
      </div>
    </div>
  )
}
