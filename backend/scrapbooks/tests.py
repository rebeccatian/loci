from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from django.contrib.auth.hashers import make_password

from .models import Scrapbook

class ScrapbookCreateTests(APITestCase):
  def setUp(self):
    self.url = reverse('scrapbook-create')

  def test_create_scrapbook(self):
    response = self.client.post(
      self.url,
      {'slug': 'summer-2026'},
      format='json'
    )

    self.assertEqual(response.status_code, status.HTTP_201_CREATED)
    self.assertEqual(Scrapbook.objects.count(), 1)
    self.assertEqual(Scrapbook.objects.get().slug, 'summer-2026')
    self.assertNotIn('passcode_hash', response.data)

  def test_duplicate_slug(self):
    Scrapbook.objects.create(slug='summer-2026')

    response = self.client.post(
      self.url,
      {'slug': 'summer-2026'},
      format='json'
    )

    self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
    self.assertEqual(Scrapbook.objects.count(), 1)

  def test_invalid_slug(self):
    for slug in ['HelloWorld', 'my_scrapbook', 'api', 'create', 'admin', '']:
      with self.subTest(slug=slug):
        response = self.client.post(
          self.url,
          {'slug': slug},
          format='json'
      )

      self.assertEqual(
        response.status_code,
        status.HTTP_400_BAD_REQUEST
      )
      self.assertIn('slug', response.data)

    self.assertEqual(Scrapbook.objects.count(), 0)

class ScrapbookLookupTests(APITestCase):
  def setUp(self):
    self.url = reverse(
      'scrapbook-lookup',
      kwargs={'slug': 'summer-2026'}
    )

  def test_public_scrapbook(self):
    Scrapbook.objects.create(slug='summer-2026')

    response = self.client.get(self.url)

    self.assertEqual(response.status_code, status.HTTP_200_OK)
    self.assertEqual(response.data, {
      'slug': 'summer-2026',
      'is_locked': False
    })

  def test_locked_scrapbook(self):
    Scrapbook.objects.create(
      slug='summer-2026',
      passcode_hash=make_password('1234')
    )

    response = self.client.get(self.url)

    self.assertEqual(response.status_code, status.HTTP_200_OK)
    self.assertEqual(response.data, {
      'slug': 'summer-2026',
      'is_locked': True
    })

  def test_missing_scrapbook(self):
    response = self.client.get(self.url)

    self.assertEqual(
      response.status_code,
      status.HTTP_404_NOT_FOUND
    )