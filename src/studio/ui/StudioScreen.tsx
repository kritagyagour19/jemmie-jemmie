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
import { StudioHeader, WaitlistBar, type StudioStep } from './StudioHeader.tsx'
import { friendlyErrorMessage, isAbortError } from './studioModel.ts'
import { matchCuratedBrand } from '../curatedBrands.ts'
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
  const fromPopStateRef = useRef(false)

  // Intake state
  const [intakeMode, setIntakeMode] = useState<IntakeMode>('url')
  const [urlValue, setUrlValue] = useState('')
  const [nameValue, setNameValue] = useState('')
  const [offerValue, setOfferValue] = useState('')
  const [traitOverrides, setTraitOverrides] = useState<Partial<Record<TraitKey, string>>>({})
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
  const [sharingBusy, setSharingBusy] = useState(false)
  const [shareError, setShareError] = useState('')
  const [sharePath, setSharePath] = useState<string | null>(null)

  // Shared route state (/team/:token or /compare/:token)
  const [overrideShare, setOverrideShare] = useState<ResolvedShareState | null>(null)
  const [previousShare, setPreviousShare] = useState<ResolvedShareState | null>(null)
  const [submittedShare, setSubmittedShare] = useState<ResolvedShareState | null>(null)
  const [lastTeamEdit, setLastTeamEdit] = useState<TeamEdit | null>(null)
  const [routeShare, setRouteShare] = useState<ResolvedShareState | null>(null)
  const [dismissedRouteKey, setDismissedRouteKey] = useState<string | null>(null)
  const [teamSubmitting, setTeamSubmitting] = useState(false)
  const [teamError, setTeamError] = useState('')

  const routeKey = shareRoute ? `${shareRoute.kind}:${shareRoute.token}` : null
  const isRouteActive = Boolean(shareRoute && routeKey !== dismissedRouteKey)

  useEffect(() => {
    setOverrideShare(null)
    setPreviousShare(null)
    setSubmittedShare(null)
    setLastTeamEdit(null)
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

  const activeBrandId =
    activeShareState?.status === 'ready'
      ? activeShareState.payload.creative.brandId ??
        matchCuratedBrand(activeShareState.payload.creative.brandName)?.id ??
        'jammie'
      : creatorStep === 'intake'
        ? 'jammie'
        : brand?.id ?? 'jammie'

  useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.dataset.brand = activeBrandId
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        activeBrandId === 'redbull'
          ? '#062766'
          : activeBrandId === 'lenskart'
            ? '#EEF4F8'
            : activeBrandId === 'apple'
              ? '#FAF5ED'
              : '#FFF4E2',
      )
    }
  }, [activeBrandId])

  // Keep browser Back/Forward aligned with in-app studio steps
  useEffect(() => {
    if (typeof window === 'undefined') return
    function onPopState(event: PopStateEvent) {
      const state = event.state as { studioStep?: StudioStep } | null
      if (!state?.studioStep) return
      fromPopStateRef.current = true
      if (state.studioStep === 'team' && previousShare) {
        setOverrideShare(previousShare)
        return
      }
      if (state.studioStep === 'compare' && submittedShare) {
        setOverrideShare(submittedShare)
        return
      }
      if (state.studioStep === 'intake') {
        setOverrideShare(null)
        setCreatorStep('intake')
      } else if (state.studioStep === 'mutate' && brand) {
        setOverrideShare(null)
        setCreatorStep('mutate')
      } else if (state.studioStep === 'editor' && draft) {
        setOverrideShare(null)
        setCreatorStep('editor')
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [brand, draft, previousShare, submittedShare])

  useEffect(() => {
    if (!hasNavigatedRef.current) {
      hasNavigatedRef.current = true
      if (typeof window !== 'undefined' && !window.history.state?.studioStep) {
        window.history.replaceState({ studioStep: activeStep }, '')
      }
      return
    }
    if (!fromPopStateRef.current && typeof window !== 'undefined') {
      const nextUrl =
        activeShareState?.status === 'ready' && activeShareState.path ? activeShareState.path : undefined
      window.history.pushState({ studioStep: activeStep }, '', nextUrl)
    }
    fromPopStateRef.current = false
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
    shellRef.current?.querySelector<HTMLElement>('[data-stage-title]')?.focus({ preventScroll: true })
  }, [activeStep, activeShareState?.status === 'ready' ? activeShareState.path : null])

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
    setMutateDirection(null)
    setSharingBusy(false)
    setTeamSubmitting(false)
  }

  async function handleReadBrand(input: BrandInput) {
    const controller = startAbortableRequest()
    setIntakeLoading(true)
    setIntakeError('')
    setIntakeErrorCode(null)
    try {
      const profile = await api.readBrand(input, controller.signal)
      if (controller.signal.aborted) return
      const overrideKeys = Object.keys(traitOverrides) as TraitKey[]
      const mergedProfile: BrandProfile =
        overrideKeys.length === 0
          ? profile
          : {
              ...profile,
              traits: [
                ...profile.traits.map((trait) => {
                  const custom = traitOverrides[trait.key]
                  return custom !== undefined ? { ...trait, value: custom, basis: 'user' as const } : trait
                }),
                ...overrideKeys
                  .filter((key) => !profile.traits.some((trait) => trait.key === key))
                  .map((key) => ({ key, value: traitOverrides[key] ?? '', basis: 'user' as const })),
              ],
            }
      setBrand(mergedProfile)
      setMutateError('')
      setCreatorStep('mutate')
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) return
      const friendly = friendlyErrorMessage(err, 'Unable to read that brand right now.')
      setIntakeError(friendly.message)
      setIntakeErrorCode(friendly.code)
    } finally {
      if (abortRef.current === controller) setIntakeLoading(false)
    }
  }

  function handleEditDraftTrait(key: TraitKey, value: string) {
    setTraitOverrides((current) => ({ ...current, [key]: value }))
  }

  function handleUrlChange(nextUrl: string) {
    const prevBrand = matchCuratedBrand(urlValue)?.id
    const nextBrand = matchCuratedBrand(nextUrl)?.id
    if (prevBrand !== nextBrand) {
      setTraitOverrides({})
    }
    setUrlValue(nextUrl)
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
      if (abortRef.current === controller) {
        setMutateLoading(false)
        setMutateDirection(null)
      }
    }
  }

  function handleAdChange(next: AdCopy) {
    setEditedAd(next)
    // Invalidate any previously created team share link so stale copy is never shared
    if (sharePath) setSharePath(null)
    if (shareError) setShareError('')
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
      setSharingBusy(false)
    }
  }

  function handleOpenLocalShare(route: ShareRoute, payload: SharePayload) {
    setTeamError('')
    const nextState: ResolvedShareState = { status: 'ready', payload, path: studioSharePath(route) }
    setPreviousShare(null)
    setSubmittedShare(null)
    setLastTeamEdit(null)
    setOverrideShare(nextState)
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
      const nextSubmitted: ResolvedShareState = { status: 'ready', payload: comparisonPayload, path }
      setLastTeamEdit(edit)
      setPreviousShare(activeShareState)
      setSubmittedShare(nextSubmitted)
      setOverrideShare(nextSubmitted)
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) return
      const friendly = friendlyErrorMessage(err, 'Could not save your team edit.')
      setTeamError(friendly.message)
    } finally {
      setTeamSubmitting(false)
    }
  }

  function handleBackToTeam() {
    if (!previousShare) return
    setOverrideShare(previousShare)
  }

  function handleStartOwnBrand() {
    abortRef.current?.abort()
    setOverrideShare(null)
    setPreviousShare(null)
    setSubmittedShare(null)
    setLastTeamEdit(null)
    if (routeKey) setDismissedRouteKey(routeKey)
    setCreatorStep('intake')
    setIntakeError('')
    setIntakeErrorCode(null)
    setMutateError('')
    setShareError('')
    setTeamError('')
    setTraitOverrides({})
  }

  return (
    <div ref={shellRef} className="st-root" data-brand={activeBrandId}>
      <div className="st-shell">
        <StudioHeader step={activeStep} homeHref={createBrandHref} onGoHome={handleStartOwnBrand} />
        <WaitlistBar referralUrl={referralUrl} onJammieClick={onJammieClick} />
        <main id="studio-main" className="st-main">
          {activeShareState ? (
            activeShareState.status === 'ready' ? (
              activeShareState.payload.kind === 'team' ? (
                <TeamInviteView
                  creative={activeShareState.payload.creative}
                  initialEdit={lastTeamEdit}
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
                  onBackToTeam={previousShare ? handleBackToTeam : undefined}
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
              traitOverrides={traitOverrides}
              loading={intakeLoading}
              error={intakeError}
              errorCode={intakeErrorCode}
              onModeChange={(next) => {
                setIntakeMode(next)
                setIntakeError('')
                setIntakeErrorCode(null)
              }}
              onUrlChange={handleUrlChange}
              onNameChange={setNameValue}
              onOfferChange={setOfferValue}
              onEditTrait={handleEditDraftTrait}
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
              onAdChange={handleAdChange}
              onResetAd={() => {
                setEditedAd({ ...draft.ad })
                setSharePath(null)
                setShareError('')
              }}
              onCreateTeamShare={handleCreateTeamShare}
              onOpenLocalShare={handleOpenLocalShare}
              onJammieClick={onJammieClick}
              onBack={() => {
                setShareError('')
                setCreatorStep('mutate')
              }}
              onStartOver={handleStartOwnBrand}
            />
          ) : (
            <BrandIntakeStage
              mode={intakeMode}
              urlValue={urlValue}
              nameValue={nameValue}
              offerValue={offerValue}
              traitOverrides={traitOverrides}
              loading={intakeLoading}
              error={intakeError}
              errorCode={intakeErrorCode}
              onModeChange={setIntakeMode}
              onUrlChange={handleUrlChange}
              onNameChange={setNameValue}
              onOfferChange={setOfferValue}
              onEditTrait={handleEditDraftTrait}
              onSubmit={(input) => void handleReadBrand(input)}
              onCancel={cancelPending}
            />
          )}
        </main>
      </div>
    </div>
  )
}
