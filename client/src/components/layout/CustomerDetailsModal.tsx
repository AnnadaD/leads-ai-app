import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Phone, 
  Mail, 
  User, 
  MapPin, 
  Calendar,
  MessageSquare,
  ShoppingBag,
  Clock
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import ChannelIcon from '@/components/common/ChannelIcon';

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  channel: 'whatsapp' | 'email';
}

interface Thread {
  id: string;
  customerId: string;
  channel: 'whatsapp' | 'email';
  subject?: string;
  priority: 'p0' | 'p1' | 'p2';
  status: string;
  unreadCount: number;
  lastUpdated: string;
  customer?: Customer;
}

interface CustomerDetailsModalProps {
  open: boolean;
  onClose: () => void;
  customer: Customer | null;
  thread: Thread | null;
}

export default function CustomerDetailsModal({ 
  open, 
  onClose, 
  customer, 
  thread 
}: CustomerDetailsModalProps) {
  if (!customer) return null;

  // Mock additional customer data (in real app, this would come from API)
  const customerProfile = {
    location: 'Mumbai, India',
    joinedDate: '2024-01-15',
    totalOrders: 12,
    lifetimeValue: '₹45,670',
    lastOrderDate: '2024-09-08',
    preferredLanguage: 'Hinglish',
    tags: ['VIP', 'Frequent Buyer', 'Mumbai'],
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Customer Details
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Basic Info */}
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-1">
              <ChannelIcon channel={customer.channel} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg text-zinc-900">
                {customer.name}
              </h3>
              <div className="space-y-1 text-sm text-zinc-600">
                {customer.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3 w-3" />
                    <span>{customer.phone}</span>
                  </div>
                )}
                {customer.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-3 w-3" />
                    <span>{customer.email}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <MapPin className="h-3 w-3" />
                  <span>{customerProfile.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-zinc-50 p-3 rounded-lg">
              <div className="text-xs text-zinc-500 mb-1">Total Orders</div>
              <div className="font-semibold text-zinc-900">{customerProfile.totalOrders}</div>
            </div>
            <div className="bg-zinc-50 p-3 rounded-lg">
              <div className="text-xs text-zinc-500 mb-1">Lifetime Value</div>
              <div className="font-semibold text-zinc-900">{customerProfile.lifetimeValue}</div>
            </div>
          </div>

          {/* Current Thread Info */}
          {thread && (
            <div className="border-t pt-4">
              <h4 className="font-medium text-zinc-900 mb-2">Current Conversation</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-600">Priority:</span>
                  <Badge variant={thread.priority === 'p0' ? 'destructive' : 'secondary'}>
                    {thread.priority.toUpperCase()}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-600">Status:</span>
                  <span className="font-medium">{thread.status}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-600">Last Activity:</span>
                  <span className="text-zinc-500">
                    {formatDistanceToNow(new Date(thread.lastUpdated), { addSuffix: true })}
                  </span>
                </div>
                {thread.unreadCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-600">Unread Messages:</span>
                    <Badge variant="destructive" className="h-5 text-xs">
                      {thread.unreadCount}
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Customer Tags */}
          <div>
            <h4 className="font-medium text-zinc-900 mb-2">Customer Tags</h4>
            <div className="flex flex-wrap gap-1">
              {customerProfile.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="border-t pt-4">
            <h4 className="font-medium text-zinc-900 mb-2">Quick Actions</h4>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="h-8">
                <MessageSquare className="h-3 w-3 mr-1" />
                Message History
              </Button>
              <Button size="sm" variant="outline" className="h-8">
                <ShoppingBag className="h-3 w-3 mr-1" />
                Order History
              </Button>
            </div>
          </div>

          {/* Recent Activity */}
          <div>
            <h4 className="font-medium text-zinc-900 mb-2">Recent Activity</h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-zinc-600">
                <Clock className="h-3 w-3" />
                <span>Last order: {customerProfile.lastOrderDate}</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-600">
                <Calendar className="h-3 w-3" />
                <span>Customer since: {customerProfile.joinedDate}</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}