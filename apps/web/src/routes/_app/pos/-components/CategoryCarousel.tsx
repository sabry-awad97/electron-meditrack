import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { MonoText } from "@/components/primitives";
import type { Category } from "@meditrack/schema";

interface CategoryCarouselProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export function CategoryCarousel({
  categories,
  selectedCategory,
  onSelectCategory,
}: CategoryCarouselProps) {
  return (
    <div className="group px-12">
      <Carousel
        opts={{
          align: "start",
          containScroll: "trimSnaps",
          dragFree: true,
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-1">
          {categories.map((category) => {
            const isSelected = selectedCategory === category.name;

            return (
              <CarouselItem key={category.id} className="pl-1 basis-auto">
                <button
                  onClick={() => onSelectCategory(category.name)}
                  className={`
                  flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border transition-all
                  ${
                    isSelected
                      ? "bg-green-600 border-green-500 text-black shadow-md shadow-green-500/20"
                      : "bg-card border-border hover:border-green-500 hover:bg-[rgba(0,229,160,0.05)]"
                  }
                `}
                >
                  <span className="text-[13px]">{category.icon}</span>
                  <MonoText
                    size="xs"
                    className={`text-[9px] uppercase tracking-[0.5px] whitespace-nowrap ${
                      isSelected ? "text-black font-bold" : ""
                    }`}
                  >
                    {category.name}
                  </MonoText>
                </button>
              </CarouselItem>
            );
          })}
        </CarouselContent>
        <CarouselPrevious className="-left-10 h-7 w-7 bg-[#0d1014]/90 backdrop-blur-sm border-border hover:bg-[rgba(0,229,160,0.1)] hover:border-green-500 opacity-0 group-hover:opacity-100 transition-opacity" />
        <CarouselNext className="-right-10 h-7 w-7 bg-[#0d1014]/90 backdrop-blur-sm border-border hover:bg-[rgba(0,229,160,0.1)] hover:border-green-500 opacity-0 group-hover:opacity-100 transition-opacity" />
      </Carousel>
    </div>
  );
}
