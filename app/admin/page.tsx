import { prisma } from '@/lib/prisma';
import { TestimonialWithProject, TestimonialStatus } from './types';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const testimonials = (await prisma.testimonial.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      project: true,
    },
  })) as unknown as TestimonialWithProject[];

  async function approveTestimonial(formData: FormData) {
    'use server';
    const id = formData.get('id');
    if (typeof id !== 'string') throw new Error('Invalid testimonial ID');
    
    await prisma.testimonial.update({
      where: { id },
      data: { status: 'APPROVED' as TestimonialStatus },
    });
  }

  async function rejectTestimonial(formData: FormData) {
    'use server';
    const id = formData.get('id');
    if (typeof id !== 'string') throw new Error('Invalid testimonial ID');

    await prisma.testimonial.update({
      where: { id },
      data: { status: 'REJECTED' as TestimonialStatus },
    });
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Testimonial Management</h1>
      <div className="grid gap-6">
        {testimonials.map((testimonial) => (
          <div key={testimonial.id} className="border p-4 rounded-lg">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold">{testimonial.authorName}</p>
                <p className="text-sm text-gray-500">
                  Project: {testimonial.project.name}
                </p>
                <p className="mt-2">{testimonial.text}</p>
                <p className="text-sm text-gray-500 mt-2">
                  Status: {testimonial.status}
                </p>
              </div>
              <div className="flex gap-2">
                <form action={approveTestimonial}>
                  <input type="hidden" name="id" value={testimonial.id} />
                  <button
                    type="submit"
                    className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
                    disabled={testimonial.status === 'APPROVED'}
                  >
                    Approve
                  </button>
                </form>
                <form action={rejectTestimonial}>
                  <input type="hidden" name="id" value={testimonial.id} />
                  <button
                    type="submit"
                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
                    disabled={testimonial.status === 'REJECTED'}
                  >
                    Reject
                  </button>
                </form>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}