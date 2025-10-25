import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Pencil, Trash2, Plus, Eye, X, ChevronRight } from 'lucide-react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { capitalizeFirst, parseArrayField } from '@/utils/helpers';
import { OutfitWithItems, ClothingItemProps } from '@/types';
import ViewOutfitsModal from './ViewOutfitsModal';
import OutfitBuilder from './OutfitBuilder';
import { OptimizedImage } from '../trash/OptimizedImage';
import { supabase } from '@/lib/supabaseClient';
import { useWardrobe } from '../contexts/WardrobeContext'; // Add this import

const ClothingItem = ({
  id = 'unknown',
  image = '/placeholder.jpg',
  name = 'Unnamed Item',
  category = 'uncategorized',
  color = 'unknown',
  location = 'unknown',
  seasons = [],
  occasions = [],
  tags = [],
  onEdit = () => {},
  onDelete = () => {},
  onAddToOutfit = () => {},
  onViewOutfit,
}: ClothingItemProps) => {
  const [showDetails, setShowDetails] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [showOutfitsModal, setShowOutfitsModal] = React.useState(false);

  const [previewOutfit, setPreviewOutfit] = useState<OutfitWithItems | null>(
    null
  );
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [editingOutfit, setEditingOutfit] = useState<OutfitWithItems | null>(
    null
  );
  const [showOutfitBuilder, setShowOutfitBuilder] = useState(false);
  const [showFullScreen, setShowFullScreen] = useState(false);
  // Get the refresh function from context
  const { refreshOutfits } = useWardrobe();

  useEffect(() => {
    const fetchPreviewOutfit = async () => {
      if (!id || id === 'unknown') return;

      setIsLoadingPreview(true);
      try {
        const { data, error } = await supabase
          .from('outfit_items')
          .select(
            `
            outfits (
              id,
              name,
              occasions,
              created_at,
              outfit_items (
                id,
                clothing_item_id,
                wardrobe_items (
                  id,
                  name,
                  category,
                  color,
                  image_url
                )
              )
            )
          `
          )
          .eq('clothing_item_id', id)
          .limit(1)
          .single();

        if (data && data.outfits) {
          setPreviewOutfit(data.outfits as any);
        }
      } catch (error) {
        console.error('Error fetching preview outfit:', error);
      } finally {
        setIsLoadingPreview(false);
      }
    };

    fetchPreviewOutfit();
  }, [id]);

  const handleViewOutfit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowOutfitsModal(true);
  };

  const handleOutfitView = (outfit: OutfitWithItems) => {
    setShowOutfitsModal(false);

    if (onViewOutfit) {
      onViewOutfit(outfit);
    }
  };

  const handleEdit = () => {
    onEdit(id);
    setShowDetails(false);
  };

  const handleDelete = () => {
    onDelete(id);
    setConfirmDelete(false);
    setShowDetails(false);
  };

  const handleAddToOutfit = () => {
    onAddToOutfit(id);
    setShowDetails(false);
  };

  const handleClose = () => {
    setShowOutfitBuilder(false);

    // Delay clearing editingOutfit so title doesn't flash
    setTimeout(() => {
      setEditingOutfit(null);
    }, 300); // match Dialog close animation duration
  };

  const handleOutfitSaved = async () => {
    // Refresh the outfits list
    await refreshOutfits();

    // Close the builder
    setShowOutfitBuilder(false);
    setEditingOutfit(null);

    // Optionally refresh the preview outfit for this item
    if (id && id !== 'unknown') {
      try {
        const { data } = await supabase
          .from('outfit_items')
          .select(
            `
            outfits (
              id,
              name,
              occasions,
              created_at,
              outfit_items (
                id,
                clothing_item_id,
                wardrobe_items (
                  id,
                  name,
                  category,
                  color,
                  image_url
                )
              )
            )
          `
          )
          .eq('clothing_item_id', id)
          .limit(1)
          .single();

        if (data && data.outfits) {
          setPreviewOutfit(data.outfits as any);
        }
      } catch (error) {
        console.error('Error refreshing preview outfit:', error);
      }
    }
  };

  // Modal data configuration
  const detailFields = [
    {
      id: 'category',
      label: 'Category',
      value: category,
      type: 'text',
    },
    {
      id: 'color',
      label: 'Color',
      value: color,
      type: 'color',
    },
    {
      id: 'location',
      label: 'Location',
      value: location,
      type: 'text',
    },
    {
      id: 'season',
      label: 'Season',
      value: parseArrayField(seasons).join(', '),
      isEmpty: parseArrayField(seasons).length === 0,
      type: 'text',
    },
  ];

  const metaFields = [
    {
      id: 'occasions',
      label: 'Occasions',
      value: parseArrayField(occasions),
      isEmpty: parseArrayField(occasions).length === 0,
      type: 'badges',
      badgeStyle:
        'bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
    },
    {
      id: 'tags',
      label: 'Tags',
      value: parseArrayField(tags),
      isEmpty: parseArrayField(tags).length === 0,
      type: 'badges',
      badgeStyle: 'bg-muted text-muted-foreground',
      prefix: '#',
    },
  ];

  // Reusable field component
  const DetailField = ({ field }) => (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        {field.label}
      </p>

      {field.type === 'color' ? (
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full border border-border"
            style={{
              backgroundColor:
                field.value === 'white' ? '#ffffff' : field.value,
            }}
          />
          <p
            className={`text-sm font-normal capitalize ${
              field.isEmpty ? 'text-muted-foreground' : 'text-foreground'
            }`}
          >
            {field.value || 'Not specified'}
          </p>
        </div>
      ) : (
        <p
          className={`text-sm font-normal capitalize ${
            field.isEmpty ? 'text-muted-foreground' : 'text-foreground'
          }`}
        >
          {field.value || 'Not specified'}
        </p>
      )}
    </div>
  );

  const MetaField = ({ field }) => (
    <div>
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
        {field.label}
      </p>

      {field.isEmpty ? (
        <span className="text-sm text-muted-foreground font-normal">
          {field.id === 'tags' ? 'No tags' : 'Not specified'}
        </span>
      ) : (
        <div className="flex flex-wrap gap-2">
          {field.value.map((item, index) => (
            <span
              key={index}
              className={`px-2.5 py-1 text-xs font-medium rounded-md ${field.badgeStyle}`}
            >
              {field.prefix || ''}
              {item.trim()}
            </span>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <Card
        className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow bg-card border border-border rounded-lg shadow-sm duration-200"
        onClick={() => setShowDetails(true)}
      >
        <div className="relative h-[220px] overflow-hidden">
          <img src={image} alt={name} className="w-full h-full object-cover" />
          <Badge className="absolute top-2 right-2 bg-white dark:bg-gray-900 text-black dark:text-white px-1.5 py-0.5 text-xs font-medium rounded border border-gray-200 dark:border-gray-700">
            {category}
          </Badge>

          {!isLoadingPreview &&
            previewOutfit &&
            previewOutfit.outfit_items &&
            previewOutfit.outfit_items.length > 0 && (
              <div className="absolute bottom-3 left-3 w-1/2 bg-primary-foreground backdrop-blur-sm rounded-sm shadow-lg">
                <button
                  className="w-full p-1 flex items-center gap-0 hover:bg-muted transition-colors"
                  onClick={handleViewOutfit}
                  type="button"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h6 className="text-left font-semibold text-xs sm:text-sm text-foreground">
                        My Looks
                      </h6>
                      <ChevronRight className="h-5 w-5 text-foreground flex-shrink-0" />
                    </div>

                    <div
                      className="flex gap-0 overflow-x-auto scrollbar-hide"
                      style={{
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                      }}
                    >
                      {previewOutfit.outfit_items.map((item, index) => {
                        const clothingItemData = item.wardrobe_items;
                        if (!clothingItemData) return null;

                        return (
                          <div
                            key={index}
                            className="flex-shrink-0 w-10 h-10 sm:w-14 sm:h-14"
                          >
                            <div className="w-full h-full bg-muted rounded-lg overflow-hidden border-2 border-border">
                              <img
                                src={clothingItemData.image_url || ''}
                                alt={clothingItemData.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </button>
              </div>
            )}
        </div>

        <CardContent className="py-1 px-2 h-[52px]">
          <h3 className="flex items-center justify-between mt-1 text-foreground">
            <span className="text-sm text-foreground capitalize ">
              {location}
            </span>
            {color && (
              <div
                className="w-4 h-4 rounded-full border border-border"
                style={{ backgroundColor: color }}
                title={color}
              />
            )}
          </h3>
          <div className="text-xs truncate text-fmuted-oreground">
            {occasions && occasions.length > 0
              ? parseArrayField(occasions).join(', ')
              : 'No occasions'}
          </div>
        </CardContent>
      </Card>

      {/* Item Outfits Modal */}
      <ViewOutfitsModal
        isOpen={showOutfitsModal}
        onClose={() => setShowOutfitsModal(false)}
        clothingItem={{
          id,
          name,
          category,
          color,
          image_url: image,
        }}
        onViewOutfit={handleOutfitView}
        onEditOutfit={outfit => {
          setEditingOutfit(outfit);
          setShowOutfitBuilder(true);
        }}
      />

      {/* Item Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="h-[100vh] max-h-[100vh] overflow-y-auto overflow-x-hidden mx-auto p-0 [&>button]:hidden bg-card">
          <div className="relative">
            <div
              className="relative w-full h-30 "
              onClick={() => setShowFullScreen(true)}
            >
              <img
                src={image}
                alt={name}
                className="w-full h-full object-cover cursor-pointer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

              <DialogPrimitive.Close
                className="absolute top-4 right-4 w-8 h-8 bg-black/20 dark:bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white dark:text-black hover:bg-black/30 dark:hover:bg-white/30 transition-colors"
                onClick={e => e.stopPropagation()}
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>
          </div>

          <div className="p-6 pb-1">
            {/* ↑ Added pb-24 to create space for the buttons */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              {detailFields.map(field => (
                <DetailField key={field.id} field={field} />
              ))}
            </div>

            <div className="space-y-4">
              {metaFields.map(field => (
                <MetaField key={field.id} field={field} />
              ))}
            </div>
          </div>

          <div className="sticky bottom-0 left-0 right-0 flex flex-row w-full justify-center gap-3 p-4 bg-gradient-to-t from-background via-background to-transparent">
            {/* ↑ Changed from absolute to sticky, added padding and background */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleEdit}
              className="flex-1 max-w-[120px]"
            >
              <Pencil className="h-4 w-4 mr-2" /> Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              className="flex-1 max-w-[120px] text-red-600 dark:text-red-400 border-red-200 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-300 dark:hover:border-red-700"
            >
              <Trash2 className="h-4 w-4 mr-2" /> Delete
            </Button>
            <Button
              onClick={handleAddToOutfit}
              size="sm"
              className="flex-1 max-w-[150px] bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Plus className="h-4 w-4 mr-2" /> Add to Outfit
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Full screen image */}
      <Dialog open={showFullScreen} onOpenChange={setShowFullScreen}>
        <DialogContent className="max-w-[100vw] max-h-[100vh] w-full h-full p-0 border-0 bg-black/95">
          <div className="relative w-full h-full flex items-center justify-center">
            <DialogPrimitive.Close className="absolute top-4 right-4 w-10 h-10 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors z-10">
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>

            <img
              src={image}
              alt={name}
              className="max-w-[95vw] max-h-[95vh] object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="sm:max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{name}"? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit outfit builder */}
      {showOutfitBuilder && (
        <OutfitBuilder
          isOpen={showOutfitBuilder}
          editingOutfit={editingOutfit}
          onClose={handleClose}
          onEditComplete={handleOutfitSaved}
          onOutfitSaved={handleOutfitSaved}
        />
      )}
    </>
  );
};

export default ClothingItem;
