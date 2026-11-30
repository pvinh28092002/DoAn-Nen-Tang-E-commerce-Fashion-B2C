import { useState, type ReactNode } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import type { Category } from "../../categories/types";

export interface DisplayCategory {
  category: Category;
  depth: number;
}

interface ProductFilterSidebarProps {
  categories: DisplayCategory[];
  selectedCategoryId: string;
  availableSizes: string[];
  selectedSizes: string[];
  availableColors: string[];
  selectedColors: string[];
  minPrice: string;
  maxPrice: string;
  hasActiveFilters: boolean;
  onSelectCategory: (categoryId: string) => void;
  onToggleSize: (size: string) => void;
  onToggleColor: (color: string) => void;
  onApplyPrice: (min: string, max: string) => void;
  onClearAll: () => void;
  showHeading?: boolean;
}

function FilterSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-neutral-200 py-4">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between text-left text-xs font-medium uppercase tracking-[0.12em] text-[#20201e]"
      >
        <span>{title}</span>
        <span className="text-base font-normal leading-none text-neutral-500">
          {isOpen ? "−" : "+"}
        </span>
      </button>

      {isOpen && <div className="mt-4">{children}</div>}
    </div>
  );
}

export default function ProductFilterSidebar({
  categories,
  selectedCategoryId,
  availableSizes,
  selectedSizes,
  availableColors,
  selectedColors,
  minPrice,
  maxPrice,
  hasActiveFilters,
  onSelectCategory,
  onToggleSize,
  onToggleColor,
  onApplyPrice,
  onClearAll,
  showHeading = true,
}: ProductFilterSidebarProps) {
  const { t } = useLanguage();
  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);
  const [prevMin, setPrevMin] = useState(minPrice);
  const [prevMax, setPrevMax] = useState(maxPrice);

  if (minPrice !== prevMin) {
    setPrevMin(minPrice);
    setMinInput(minPrice);
  }

  if (maxPrice !== prevMax) {
    setPrevMax(maxPrice);
    setMaxInput(maxPrice);
  }

  return (
    <div className="text-[#20201e]">
      {showHeading && (
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-medium tracking-tight">
            {t.plp.filter}
          </h2>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs text-neutral-500 underline underline-offset-4 transition hover:text-black"
            >
              {t.plp.clearAll}
            </button>
          )}
        </div>
      )}

      {!showHeading && hasActiveFilters && (
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-neutral-500 underline underline-offset-4 transition hover:text-black"
          >
            {t.plp.clearAll}
          </button>
        </div>
      )}

      <FilterSection title={t.plp.shop}>
        <ul className="space-y-2 text-sm">
          <li>
            <button
              type="button"
              onClick={() => onSelectCategory("")}
              className={`block w-full text-left transition ${
                !selectedCategoryId
                  ? "font-medium text-[#20201e]"
                  : "text-neutral-500 hover:text-[#20201e]"
              }`}
            >
              {t.plp.all}
            </button>
          </li>
          {categories.map(({ category, depth }) => {
            const isSelected = category.id === selectedCategoryId;
            return (
              <li key={category.id} className={depth > 0 ? "pl-3" : undefined}>
                <button
                  type="button"
                  onClick={() =>
                    onSelectCategory(isSelected ? "" : category.id)
                  }
                  className={`block w-full text-left transition ${
                    isSelected
                      ? "font-medium text-[#20201e]"
                      : "text-neutral-500 hover:text-[#20201e]"
                  }`}
                >
                  {category.name}
                </button>
              </li>
            );
          })}
        </ul>
      </FilterSection>

      <FilterSection title={t.plp.size}>
        {availableSizes.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {availableSizes.map((size) => {
              const isSelected = selectedSizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => onToggleSize(size)}
                  aria-pressed={isSelected}
                  className={`border px-3 py-1.5 text-xs transition ${
                    isSelected
                      ? "border-[#20201e] bg-[#20201e] text-white"
                      : "border-neutral-200 bg-white text-neutral-700 hover:border-[#20201e]"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-neutral-400">{t.plp.noSizes}</p>
        )}
      </FilterSection>

      <FilterSection title={t.plp.color}>
        {availableColors.length > 0 ? (
          <ul className="space-y-2 text-sm">
            {availableColors.map((color) => {
              const isSelected = selectedColors.includes(color);
              return (
                <li key={color}>
                  <button
                    type="button"
                    onClick={() => onToggleColor(color)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center gap-2.5 text-left transition ${
                      isSelected
                        ? "font-medium text-[#20201e]"
                        : "text-neutral-500 hover:text-[#20201e]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${
                        isSelected
                          ? "border-[#20201e] bg-[#20201e] text-white"
                          : "border-neutral-300 bg-white"
                      }`}
                    >
                      {isSelected && (
                        <span className="h-1.5 w-1.5 bg-white" />
                      )}
                    </span>
                    <span>{color}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-xs text-neutral-400">{t.plp.noColors}</p>
        )}
      </FilterSection>

      <FilterSection title={t.plp.price}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onApplyPrice(minInput, maxInput);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter-min-price" className="sr-only">
                {t.plp.minPricePlaceholder}
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                inputMode="numeric"
                value={minInput}
                onChange={(event) => setMinInput(event.target.value)}
                placeholder={t.plp.minPricePlaceholder}
                className="w-full border border-neutral-200 bg-white px-2.5 py-2 text-xs text-[#20201e] placeholder:text-neutral-400 focus:border-[#20201e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className="sr-only">
                {t.plp.maxPricePlaceholder}
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                inputMode="numeric"
                value={maxInput}
                onChange={(event) => setMaxInput(event.target.value)}
                placeholder={t.plp.maxPricePlaceholder}
                className="w-full border border-neutral-200 bg-white px-2.5 py-2 text-xs text-[#20201e] placeholder:text-neutral-400 focus:border-[#20201e] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full border border-[#20201e] px-4 py-2 text-xs font-medium uppercase tracking-[0.1em] text-[#20201e] transition hover:bg-[#20201e] hover:text-white"
          >
            {t.plp.apply}
          </button>
        </form>
      </FilterSection>
    </div>
  );
}
