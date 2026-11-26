import type { ReadingsRepository } from './readings.repository';
import type { ReadingsPage, ReadingsQuery } from './readings.schemas';

export async function getReadingsPage(
  repository: ReadingsRepository,
  query: ReadingsQuery,
): Promise<ReadingsPage> {
  const content = await repository.findPage(query);
  const totalElements = await repository.count();
  const totalPages = Math.ceil(totalElements / query.size);

  return {
    content,
    totalElements,
    totalPages,
    page: query.page,
    size: query.size,
  };
}
