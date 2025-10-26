(function () {
  const script = document.currentScript as HTMLScriptElement;
  if (!script) {
    console.error('Display widget: Script element not found');
    return;
  }

  const key = script.getAttribute('data-key');
  if (!key) {
    console.error('Display widget: Missing data-key attribute');
    return;
  }
  const widgetKey: string = key;

  const styles = document.createElement('style');
  styles.textContent = `
    .testimonial-display {
      max-width: 600px;
      margin: 1rem 0;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .testimonial-item {
      border: 1px solid #eee;
      padding: 1rem;
      margin-bottom: 1rem;
      border-radius: 8px;
      background: white;
    }
    .testimonial-author {
      font-weight: 600;
      margin-bottom: 0.5rem;
    }
    .testimonial-text {
      color: #444;
      line-height: 1.5;
    }
    .testimonial-meta {
      font-size: 0.875rem;
      color: #666;
      margin-top: 0.5rem;
    }
  `;

  const container = document.createElement('div');
  container.className = 'testimonial-display';

  async function loadTestimonials() {
    try {
      const response = await fetch(`/api/widgets/${encodeURIComponent(widgetKey)}/testimonials`);
      if (!response.ok) throw new Error('Failed to load testimonials');
      
      const testimonials = await response.json();
      container.innerHTML = testimonials.length ? testimonials
        .map((t: any) => `
          <div class="testimonial-item">
            <div class="testimonial-author">${escapeHtml(t.authorName)}</div>
            <div class="testimonial-text">${escapeHtml(t.text)}</div>
            ${t.roleOrCompany ? `<div class="testimonial-meta">${escapeHtml(t.roleOrCompany)}</div>` : ''}
          </div>
        `).join('') : '<p>No testimonials yet.</p>';
    } catch (error) {
      container.innerHTML = '<p>Failed to load testimonials.</p>';
    }
  }

  // Simple HTML escape function
  function escapeHtml(unsafe: string) {
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // Insert styles and container
  if (script.parentNode) {
    script.parentNode.insertBefore(styles, script);
    script.parentNode.insertBefore(container, script);
    loadTestimonials();
  } else {
    console.error('Display widget: Cannot find parent node to insert widget');
  }
})();