import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Package, Share2, AlertTriangle } from "lucide-react";
import type { InventoryItem } from "@shared/schema";

export default function Catalog() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  const { data: inventory = [], isLoading: inventoryLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(price / 100);
  };

  return (
    <MainLayout>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Product Catalog</h1>
            <p className="text-gray-600 dark:text-gray-400">Manage your inventory and share products</p>
          </div>
          <Button data-testid="button-add-product">
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </Button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search products by name or SKU..."
            className="pl-10"
            data-testid="input-search-products"
          />
        </div>

        {/* Product Grid */}
        {inventoryLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : inventory.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {inventory.map((item: InventoryItem) => (
              <Card key={item.id} className="hover:shadow-md transition-shadow" data-testid={`card-product-${item.id}`}>
                <CardHeader className="pb-4">
                  {/* Product Image Placeholder */}
                  <div className="h-32 bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-900 dark:to-primary-800 rounded-lg flex items-center justify-center mb-3">
                    <Package className="w-12 h-12 text-primary-600 dark:text-primary-400" />
                  </div>
                  
                  <div className="space-y-2">
                    <CardTitle className="text-lg line-clamp-2" data-testid={`text-product-name-${item.id}`}>
                      {item.name}
                    </CardTitle>
                    <p className="text-sm text-gray-500 dark:text-gray-400" data-testid={`text-product-sku-${item.id}`}>
                      SKU: {item.sku}
                    </p>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Price and Stock */}
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-semibold text-primary-600 dark:text-primary-400" data-testid={`text-product-price-${item.id}`}>
                      {formatPrice(item.price)}
                    </div>
                    <div className="flex items-center space-x-2">
                      {item.stock && item.stock <= 5 && (
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                      )}
                      <Badge 
                        variant={item.stock && item.stock > 10 ? "default" : item.stock && item.stock > 5 ? "secondary" : "destructive"}
                        data-testid={`badge-stock-${item.id}`}
                      >
                        Stock: {item.stock || 0}
                      </Badge>
                    </div>
                  </div>

                  {/* Stock Status */}
                  {item.stock <= 5 && (
                    <div className="flex items-center space-x-2 text-sm text-yellow-600 dark:text-yellow-400">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Low Stock Alert</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1" 
                      data-testid={`button-edit-product-${item.id}`}
                    >
                      Edit
                    </Button>
                    <Button 
                      size="sm" 
                      className="flex-1" 
                      data-testid={`button-share-whatsapp-${item.id}`}
                    >
                      <Share2 className="w-4 h-4 mr-1" />
                      Share on WhatsApp
                    </Button>
                  </div>

                  {/* Quick Actions */}
                  <div className="border-t pt-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Quick Actions:</p>
                    <div className="flex space-x-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-xs"
                        data-testid={`button-create-order-${item.id}`}
                      >
                        Create Order
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-xs"
                        data-testid={`button-generate-invoice-${item.id}`}
                      >
                        Generate Invoice
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No products found</h3>
              <p className="text-gray-500 dark:text-gray-400">
                Start by adding your first product to the catalog.
              </p>
              <Button className="mt-4" data-testid="button-add-first-product">
                <Plus className="w-4 h-4 mr-2" />
                Add Product
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}
