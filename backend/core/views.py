from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.contrib.auth.models import User
from django.db.models import Q
from .models import Role, UserProfile, Message
from .serializers import UserSerializer, RoleSerializer, MessageSerializer

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().select_related('profile', 'profile__role')
    serializer_class = UserSerializer

    @action(detail=False, methods=['get'])
    def current(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer


class MessageViewSet(viewsets.ModelViewSet):
    """Mesaj ViewSet - Gönder, Al, Sil"""
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Sadece kullanıcının gönderdiği veya aldığı mesajlar"""
        user = self.request.user
        return Message.objects.filter(
            Q(sender=user, sender_deleted=False) | Q(recipient=user, recipient_deleted=False)
        ).select_related('sender', 'recipient')

    @action(detail=False, methods=['get'])
    def conversations(self, request):
        """Konuşmaları listele (unique sender/recipient çiftleri)"""
        user = request.user
        
        # Kullanıcının konuştuğu kişileri bul
        sent_to = Message.objects.filter(
            sender=user, sender_deleted=False
        ).values_list('recipient_id', flat=True).distinct()
        
        received_from = Message.objects.filter(
            recipient=user, recipient_deleted=False
        ).values_list('sender_id', flat=True).distinct()
        
        conversation_user_ids = set(sent_to) | set(received_from)
        conversation_users = User.objects.filter(id__in=conversation_user_ids)
        
        # Son mesaj bilgisini ekle
        conversations = []
        
        # Mesajlaşma izni kontrolü - restricted mi?
        user_role = user.profile.role
        is_restricted = False
        
        if user_role and user_role.messaging_permissions:
            if str(user.id) in user_role.messaging_permissions:
                allowed_recipients = user_role.messaging_permissions[str(user.id)]
                # Eğer allowed_recipients boş listeyse, kimseyle mesajlaşamaz
                if not allowed_recipients:
                    is_restricted = True
        
        # Restricted kullanıcıysa boş liste döndür
        if is_restricted:
            return Response({
                'conversations': [],
                'restricted': True,
                'message': 'Kimseyle mesajlaşmaya yetkiniz bulunmamaktadır'
            })
        
        for conv_user in conversation_users:
            last_msg = Message.objects.filter(
                Q(sender=user, recipient=conv_user, sender_deleted=False) |
                Q(sender=conv_user, recipient=user, recipient_deleted=False)
            ).order_by('-created_at').first()
            
            unread_count = Message.objects.filter(
                sender=conv_user, recipient=user, is_read=False, recipient_deleted=False
            ).count()
            
            conversations.append({
                'id': conv_user.id,
                'username': conv_user.username,
                'first_name': conv_user.first_name,
                'last_name': conv_user.last_name,
                'last_message': MessageSerializer(last_msg).data if last_msg else None,
                'unread_count': unread_count
            })
        
        return Response(conversations)

    @action(detail=False, methods=['get'])
    def with_user(self, request):
        """Belirli bir kullanıcıyla olan mesajları getir"""
        other_user_id = request.query_params.get('user_id')
        if not other_user_id:
            return Response({'error': 'user_id gerekli'}, status=status.HTTP_400_BAD_REQUEST)
        
        user = request.user
        try:
            other_user = User.objects.get(id=other_user_id)
        except User.DoesNotExist:
            return Response({'error': 'Kullanıcı bulunamadı'}, status=status.HTTP_404_NOT_FOUND)
        
        messages = Message.objects.filter(
            Q(sender=user, recipient=other_user, sender_deleted=False) |
            Q(sender=other_user, recipient=user, recipient_deleted=False)
        ).select_related('sender', 'recipient').order_by('created_at')
        
        # Okunmamış mesajları oku olarak işaretle
        Message.objects.filter(
            sender=other_user, recipient=user, is_read=False, recipient_deleted=False
        ).update(is_read=True)
        
        serializer = self.get_serializer(messages, many=True)
        return Response(serializer.data)

    def create(self, request, *args, **kwargs):
        """Mesaj gönder - Mesajlaşma izni kontrolü"""
        recipient_id = request.data.get('recipient')
        user = request.user
        
        # Recipient kontrolü
        try:
            recipient = User.objects.get(id=recipient_id)
        except User.DoesNotExist:
            return Response({'error': 'Alıcı bulunamadı'}, status=status.HTTP_404_NOT_FOUND)
        
        # Mesajlaşma izni kontrolü
        if not self._can_message(user, recipient):
            # Detaylı hata mesajı - kullanıcının kiminle mesajlaşabileceğini kontrol et
            sender_role = user.profile.role
            if sender_role and sender_role.messaging_permissions:
                if str(user.id) in sender_role.messaging_permissions:
                    return Response(
                        {'error': 'Kimseyle mesajlaşmaya yetkiniz bulunmamaktadır', 
                         'permission_denied': True},
                        status=status.HTTP_403_FORBIDDEN
                    )
            
            return Response(
                {'error': f'{recipient.username} ile mesajlaşma izniniz yoktur'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        return super().create(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def mark_as_read(self, request, pk=None):
        """Mesajı okundu olarak işaretle"""
        message = self.get_object()
        if message.recipient != request.user:
            return Response(
                {'error': 'Sadece alıcı işaretleyebilir'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        message.is_read = True
        message.save()
        
        serializer = self.get_serializer(message)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def soft_delete(self, request, pk=None):
        """Mesajı soft delete (kendi görüntüsünden sil ama DB'de tut)"""
        message = self.get_object()
        
        if message.sender == request.user:
            message.sender_deleted = True
        elif message.recipient == request.user:
            message.recipient_deleted = True
        else:
            return Response(
                {'error': 'Sadece gönderen veya alan silebilir'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        message.save()
        serializer = self.get_serializer(message)
        return Response(serializer.data)

    def _can_message(self, sender, recipient):
        """
        Mesajlaşma izni kontrolü - SuperAdmin kuralları
        - SuperAdmin herkesle mesajlaşabilir
        - SuperAdmin'e herkes mesaj gönderebilir (yetki olmasa da)
        - Diğer kullanıcılar rol izinlerine bakılır
        """
        # Kendi kendine mesaj gönderemez
        if sender == recipient:
            return False
        
        sender_role = sender.profile.role
        recipient_role = recipient.profile.role
        
        # SuperAdmin her zaman mesajlaşabilir
        if sender_role and sender_role.name.lower() == 'superadmin':
            return True
        
        # SuperAdmin'e kimse mesaj gönderebilir (yetki sınırlaması yok)
        if recipient_role and recipient_role.name.lower() == 'superadmin':
            return True
        
        if not sender_role:
            return True  # Role yoksa herkesel mesajlaşabilir
        
        messaging_perms = sender_role.messaging_permissions
        
        # messaging_permissions boşsa herkesel mesajlaşabilir
        if not messaging_perms:
            return True
        
        # Gönderenin ID'si permissions'da varsa kontrol et
        if str(sender.id) in messaging_perms:
            allowed_recipients = messaging_perms[str(sender.id)]
            return recipient.id in allowed_recipients
        
        # ID yoksa herkesel mesajlaşabilir
        return True
