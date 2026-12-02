import { useState, type ReactNode } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import { type AtlasIngredient } from '@/data/formulation'
import { useIngredientImages } from '@/lib/useIngredientImages'
import './IngredientFeature.css'

type IngredientFeatureProps = {
  ingredients: readonly AtlasIngredient[]
  variant: 'home' | 'atlas' | 'compact'
  introduction: ReactNode
  children?: ReactNode
}

export default function IngredientFeature({ ingredients, variant, introduction, children }: IngredientFeatureProps) {
  const editorialImages = useIngredientImages()
  const [selection, setSelection] = useState(ingredients[0]?.id)
  const ingredient = ingredients.find(item => item.id === selection) ?? ingredients[0]
  if (!ingredient) return null

  const photograph = editorialImages.find(item => item.slot === ingredient.id)
  const src = photograph?.src || ingredient.image

  return (
    <Tabs.Root
      className={`ingredient-feature ingredient-feature--${variant}`}
      value={ingredient.id}
      onValueChange={setSelection}
      activationMode="manual"
    >
      <div className="ingredient-feature-intro">{introduction}</div>
      <figure className="ingredient-feature-image">
        <div className="ingredient-feature-frame">
          <img
            key={src}
            src={src}
            alt={photograph?.alt || ingredient.alt}
            width={640}
            height={640}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: ingredient.position }}
          />
        </div>
        <figcaption>Ingredient and texture photography</figcaption>
      </figure>
      <div className="ingredient-feature-body">
        <Tabs.List className="ingredient-feature-tabs" aria-label="Select an ingredient">
          {ingredients.map(item => <Tabs.Trigger key={item.id} value={item.id}>{item.name}</Tabs.Trigger>)}
        </Tabs.List>
        <div className="ingredient-feature-panels">
          {ingredients.map((item, index) => {
            const inactive = item.id !== ingredient.id
            return (
              <Tabs.Content className="ingredient-feature-panel" key={item.id} value={item.id} forceMount inert={inactive} aria-hidden={inactive || undefined}>
                <p className="ingredient-feature-role">
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  {item.role}
                </p>
                <h3>{item.name}</h3>
                <p>{item.copy}</p>
              </Tabs.Content>
            )
          })}
        </div>
        {children}
      </div>
    </Tabs.Root>
  )
}
