import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';

interface Email {
  id: string;
  from: string;
  subject: string;
  date: string;
  body: string;
}

export default function EmailPanel() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [activeTab, setActiveTab] = useState('inbox');
  const [composing, setComposing] = useState(false);
  const [newEmail, setNewEmail] = useState({
    to: '',
    subject: '',
    body: ''
  });

  const handleSendEmail = async () => {
    // TODO: Implement email sending via SMTP
    console.log('Sending email:', newEmail);
    setComposing(false);
    setNewEmail({ to: '', subject: '', body: '' });
  };

  return (
    <Card className="bg-black/50 border-white/10 text-white p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Email</h2>
        <Button
          variant="outline"
          onClick={() => setComposing(true)}
        >
          Compose
        </Button>
      </div>

      {composing ? (
        <div className="space-y-4">
          <Input
            placeholder="To"
            value={newEmail.to}
            onChange={e => setNewEmail({ ...newEmail, to: e.target.value })}
            className="bg-black/30"
          />
          <Input
            placeholder="Subject"
            value={newEmail.subject}
            onChange={e => setNewEmail({ ...newEmail, subject: e.target.value })}
            className="bg-black/30"
          />
          <Textarea
            placeholder="Message"
            value={newEmail.body}
            onChange={e => setNewEmail({ ...newEmail, body: e.target.value })}
            className="min-h-[200px] bg-black/30"
          />
          <div className="flex gap-4">
            <Button onClick={handleSendEmail}>Send</Button>
            <Button variant="ghost" onClick={() => setComposing(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-black/30">
            <TabsTrigger value="inbox">Inbox</TabsTrigger>
            <TabsTrigger value="sent">Sent</TabsTrigger>
            <TabsTrigger value="drafts">Drafts</TabsTrigger>
          </TabsList>

          <TabsContent value="inbox">
            {emails.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No emails in inbox
              </div>
            ) : (
              <div className="space-y-2">
                {emails.map(email => (
                  <div
                    key={email.id}
                    className="p-4 rounded-lg bg-black/30 hover:bg-black/40 cursor-pointer"
                  >
                    <div className="flex justify-between">
                      <span>{email.from}</span>
                      <span className="text-gray-500">{email.date}</span>
                    </div>
                    <div className="font-medium">{email.subject}</div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="sent">
            <div className="text-center py-8 text-gray-500">
              No sent emails
            </div>
          </TabsContent>

          <TabsContent value="drafts">
            <div className="text-center py-8 text-gray-500">
              No draft emails
            </div>
          </TabsContent>
        </Tabs>
      )}
    </Card>
  );
}
