import { TRIGGER_ASSETS, TILE_ASSETS } from '../../../assets/assetMapping'
import { TRIGGER_DEF_BY_TYPE } from '../../../data/trigger.defs'
import type { AiCostEstimate, AiImageGenerationResult, AiImagePromptPayload, AiImageProvider } from './provider.types'
import { mockGenerateImages } from '../../components/ai/mockAiProvider'

function framesForTemplate(t: string): number {
  if (t === 'horizontal_1x4') return 4
  if (t === 'horizontal_1x8') return 8
  return 1
}

function inferDefaultCellsFromAssetId(assetId: string): { w: number; h: number } {
  // If assetId matches a known trigger asset, use that trigger’s default size.
  const foundTrigger = Object.entries(TRIGGER_ASSETS).find(([, v]) => v.assetId === assetId)
  if (foundTrigger) {
    const triggerType = foundTrigger[0] as keyof typeof TRIGGER_ASSETS
    return TRIGGER_DEF_BY_TYPE[triggerType]?.defaultSize ?? { w: 1, h: 1 }
  }

  // If assetId matches a known tile asset, assume 1x1.
  const foundTile = Object.entries(TILE_ASSETS).find(([, v]) => v.assetId === assetId)
  if (foundTile) return { w: 1, h: 1 }

  return { w: 1, h: 1 }
}

export class MockAiImageProvider implements AiImageProvider {
  readonly id = 'mock_images'
  readonly displayName = 'Local Mock Images (no network)'
  readonly mode = 'mock' as const

  async estimateCost(_payload: AiImagePromptPayload, _promptText: string): Promise<AiCostEstimate | null> {
    return { text: '0' }
  }

  async generate(payload: AiImagePromptPayload, _promptText: string): Promise<AiImageGenerationResult> {
    const frames = framesForTemplate(payload.spriteSheetTemplate)
    const cells = inferDefaultCellsFromAssetId(payload.assetId)

    const imgs = await mockGenerateImages({
      assetId: payload.assetId,
      assetType: payload.assetType,
      states: payload.requiredStates,
      cellsW: cells.w,
      cellsH: cells.h,
      frames,
      pxPerCell: payload.gridSizePx,
      seed: payload.seed,
      palette: payload.palette,
      style: payload.style,
    })

    return {
      images: imgs.map((i) => ({
        state: i.state,
        blob: i.blob,
        url: i.url,
        widthPx: i.width,
        heightPx: i.height,
        frames: i.frames,
      })),
    }
  }
}


