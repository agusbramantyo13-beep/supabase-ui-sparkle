import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronsUpDown } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/contexts/StoreContext";
import { applyInventoryChange } from "@/lib/stockHistory";

interface ProductVariant {
  id: string;
  name: string;
  product_name: string;
}

interface InventoryFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  type: 'add' | 'remove' | 'adjust';
}

export function InventoryForm({ open, onOpenChange, onSuccess, type }: InventoryFormProps) {
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [formData, setFormData] = useState({
    variant_id: "",
    quantity: "",
    reason: ""
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { currentStoreId } = useStore();

  const selectedVariant = variants.find(v => v.id === formData.variant_id);
  const filteredVariants = variants.filter(v =>
    v.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    if (open) {
      fetchVariants();
    }
  }, [open]);

  useEffect(() => {
    setFormData({
      variant_id: "",
      quantity: "",
      reason: ""
    });
    setSearchQuery("");
    setPickerOpen(false);
  }, [open]);

  const fetchVariants = async () => {
    const { data, error } = await supabase
      .from('variants')
      .select(`
        id,
        name,
        products!inner(name)
      `)
      .eq('store_id', currentStoreId)
      .order('name');

    if (error) {
      toast({
        title: "Gagal",
        description: "Gagal memuat varian produk",
        variant: "destructive"
      });
      return;
    }

    const formattedVariants = data?.map(variant => ({
      id: variant.id.toString(),
      name: variant.name,
      product_name: variant.products.name
    })) || [];

    setVariants(formattedVariants);
  };

  const getMovementType = () => {
    switch (type) {
      case 'add': return 'in';
      case 'remove': return 'out';
      case 'adjust': return 'in';
      default: return 'in';
    }
  };

  const getTitle = () => {
    switch (type) {
      case 'add': return 'Tambah Inventori';
      case 'remove': return 'Kurangi Inventori';
      case 'adjust': return 'Sesuaikan Inventori';
      default: return 'Pergerakan Inventori';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.variant_id || !formData.quantity) {
      toast({
        title: "Gagal",
        description: "Harap isi semua field yang wajib",
        variant: "destructive"
      });
      return;
    }

    const quantity = parseInt(formData.quantity);
    if (isNaN(quantity) || quantity <= 0) {
      toast({
        title: "Gagal",
        description: "Masukkan jumlah yang valid",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const { data: currentInventory } = await supabase
        .from('inventory')
        .select('id, quantity')
        .eq('variant_id', parseInt(formData.variant_id))
        .maybeSingle();

      const currentQty = currentInventory?.quantity || 0;
      let newQuantity = currentQty;
      let historyType: 'product_added' | 'product_reduced' | 'stock_adjustment' = 'stock_adjustment';

      switch (type) {
        case 'add':
          newQuantity = currentQty + quantity;
          historyType = 'product_added';
          break;
        case 'remove':
          newQuantity = Math.max(0, currentQty - quantity);
          historyType = 'product_reduced';
          break;
        case 'adjust':
          newQuantity = quantity;
          historyType = 'stock_adjustment';
          break;
      }

      await applyInventoryChange({
        variantId: parseInt(formData.variant_id),
        newQuantity,
        type: historyType,
        notes: formData.reason || null,
      });

      toast({
        title: "Berhasil",
        description: `Inventori berhasil ${type === 'add' ? 'ditambahkan' : type === 'remove' ? 'dikurangi' : 'disesuaikan'}`,
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Gagal",
        description: error.message || "Gagal memperbarui inventori",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{getTitle()}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="variant">Varian Produk *</Label>
            <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={pickerOpen}
                  className="h-auto min-h-9 w-full justify-between whitespace-normal break-words text-left"
                >
                  <span className="line-clamp-2">
                    {selectedVariant
                      ? `${selectedVariant.product_name} - ${selectedVariant.name}`
                      : "Pilih varian produk"}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <div className="p-2 border-b">
                  <Input
                    placeholder="Cari produk..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-9 text-base md:text-sm"
                    autoComplete="off"
                    autoCorrect="off"
                  />
                </div>
                <div
                  className="max-h-60 overflow-y-auto"
                  onTouchMove={(e) => e.stopPropagation()}
                  onWheel={(e) => e.stopPropagation()}
                >
                  {filteredVariants.length > 0 ? (
                    filteredVariants.map((variant) => (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, variant_id: variant.id });
                          setPickerOpen(false);
                          setSearchQuery("");
                        }}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                      >
                        {variant.product_name} - {variant.name}
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-3 text-sm text-muted-foreground text-center">
                      Tidak ada produk ditemukan
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label htmlFor="quantity">
              {type === 'adjust' ? 'Jumlah Baru' : 'Jumlah'} *
            </Label>
            <Input
              id="quantity"
              type="number"
              min="0"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              placeholder="Masukkan jumlah"
            />
          </div>

          <div>
            <Label htmlFor="reason">Alasan (Opsional)</Label>
            <Textarea
              id="reason"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              placeholder="Masukkan alasan perubahan inventori..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Batal
            </Button>
            <Button type="submit" disabled={loading} className="flex-1 bg-gradient-primary">
              {loading ? "Memproses..." : "Konfirmasi"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}